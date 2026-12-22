import "server-only";

import { and, eq } from "drizzle-orm";
import Stripe from "stripe";

import {
  accountOf,
  getSubscription,
  ownedBy,
  ownerColumns,
  type Account,
} from "@/lib/billing/account";
import { PRO, TEAM, TOP_UP } from "@/lib/billing/costs";
import { stripeIsLive } from "@/lib/billing/mode";
import { db, schema } from "@/lib/db";
import { InputError } from "@/lib/errors";
import type { Workspace } from "@/lib/workspaces";

/** Marks the portal settings that scripts/stripe-setup.mjs creates. */
const APP = "glisten";

let client: Stripe | undefined;

export function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new InputError(
      "Payments aren't set up yet (STRIPE_SECRET_KEY is missing).",
      503,
    );
  }
  // Short, because webhooks call Stripe while holding the account's lock.
  client ??= new Stripe(key, { timeout: 10_000, maxNetworkRetries: 1 });
  return client;
}

/** Whether a finished checkout has reached us through the webhook. */
export async function purchaseArrived(account: Account, sessionId: string) {
  const topUp = await db.query.creditGrant.findFirst({
    where: and(
      ownedBy(schema.creditGrant, account),
      eq(schema.creditGrant.stripeRef, sessionId),
    ),
  });
  if (topUp) return true;
  if (!process.env.STRIPE_SECRET_KEY) return false;
  const session = await getStripe()
    .checkout.sessions.retrieve(sessionId)
    .catch(() => null);
  const invoice =
    typeof session?.invoice === "string"
      ? session.invoice
      : session?.invoice?.id;
  if (!invoice) return false;
  const month = await db.query.creditGrant.findFirst({
    where: and(
      ownedBy(schema.creditGrant, account),
      eq(schema.creditGrant.stripeRef, invoice),
    ),
  });
  return Boolean(month);
}

async function findCustomer(account: Account) {
  const row = await db.query.billingCustomer.findFirst({
    where: and(
      ownedBy(schema.billingCustomer, account),
      eq(schema.billingCustomer.livemode, stripeIsLive()),
    ),
  });
  return row?.stripeCustomerId;
}

/** A team is its own customer, billed at its owner's address. */
async function getOrCreateCustomer(workspace: Workspace, email: string) {
  const account = accountOf(workspace);
  const existing = await findCustomer(account);
  if (existing) return existing;

  const customer = await getStripe().customers.create({
    email,
    name: workspace.teamId ? workspace.name : undefined,
    metadata: account,
  });
  await db
    .insert(schema.billingCustomer)
    .values({
      ...ownerColumns(account),
      livemode: customer.livemode,
      stripeCustomerId: customer.id,
    })
    .onConflictDoNothing();
  // Two requests at once: both use whichever customer was saved first.
  return (await findCustomer(account)) ?? customer.id;
}

/** Deletes an account's customer, which ends its plan now without a refund. */
export async function deleteCustomer(account: Account) {
  const customer = await findCustomer(account);
  if (!customer) return;
  try {
    await getStripe().customers.del(customer);
  } catch (error) {
    // Already deleted by an earlier try.
    if (
      !(error instanceof Stripe.errors.StripeError) ||
      error.code !== "resource_missing"
    ) {
      throw error;
    }
  }
}

/**
 * Prepares a team's customer for a new owner, who hasn't agreed to pay: the
 * plan ends with the month that's paid for, and the old owner's card goes.
 */
export async function handOverCustomer(teamId: string, email: string) {
  const customer = await findCustomer({ teamId });
  if (!customer) return;
  const stripe = getStripe();
  const [subscriptions, checkouts, cards] = await Promise.all([
    stripe.subscriptions.list({ customer, expand: ["data.latest_invoice"] }),
    stripe.checkout.sessions.list({ customer, status: "open", limit: 100 }),
    stripe.paymentMethods.list({ customer, limit: 100 }),
  ]);
  for (const { id } of checkouts.data) {
    await stripe.checkout.sessions.expire(id);
  }
  for (const subscription of subscriptions.data) {
    // Seats still waiting to be paid would go on the old owner's card.
    const latest = subscription.latest_invoice as Stripe.Invoice | null;
    if (subscription.pending_update && latest?.id && latest.status === "open") {
      await stripe.invoices.voidInvoice(latest.id);
    }
    if (!subscription.cancel_at_period_end && subscription.cancel_at === null) {
      await stripe.subscriptions.update(subscription.id, {
        cancel_at_period_end: true,
      });
    }
  }
  for (const { id } of cards.data) await stripe.paymentMethods.detach(id);
  await stripe.customers.update(customer, {
    email,
    address: "",
    phone: "",
    shipping: "",
  });
}

async function findPrice(lookupKey: string) {
  const { data } = await getStripe().prices.list({
    lookup_keys: [lookupKey],
    active: true,
    limit: 1,
  });
  if (!data[0]) {
    throw new InputError(
      "Prices aren't set up in Stripe yet (npm run stripe:setup).",
      503,
    );
  }
  return data[0].id;
}

/** A plan (Pro for a person, Team for a team) or a pack of credits. */
export type Purchase = "plan" | "topup";

/**
 * Stripe's checkout page in our colours. The half with the card form stays
 * white, and the logo comes from the branding settings in Stripe's dashboard.
 */
const CHECKOUT_LOOK = {
  display_name: "Glisten AI",
  background_color: "#070815",
  button_color: "#ffd057",
  border_style: "pill",
  font_family: "be_vietnam_pro",
} as const;

/**
 * Starts a Stripe Checkout. By default our own checkout page takes the payment
 * with the `clientSecret`; `hosted` returns the `url` of Stripe's page instead.
 */
export async function createCheckout(
  workspace: Workspace,
  {
    purchase,
    seats,
    email,
    hosted,
  }: { purchase: Purchase; seats: number; email: string; hosted: boolean },
  origin: string,
) {
  const stripe = getStripe();
  const account = accountOf(workspace);
  if (purchase === "topup" && !(await getSubscription(account))) {
    throw new InputError("Top-ups come with a plan. Subscribe first.");
  }
  const customer = await getOrCreateCustomer(workspace, email);
  if (purchase === "plan") await assertNoSubscription(customer);

  const plan = workspace.teamId ? TEAM : PRO;
  const billing = `${origin}/app/settings/billing`;
  const doneUrl = `${billing}?session={CHECKOUT_SESSION_ID}`;
  const metadata = { ...account, purchase };
  const session = await stripe.checkout.sessions.create({
    customer,
    metadata,
    line_items: [
      {
        price: await findPrice((purchase === "plan" ? plan : TOP_UP).lookupKey),
        quantity: purchase === "plan" && workspace.teamId ? seats : 1,
      },
    ],
    ...(purchase === "plan"
      ? { mode: "subscription", subscription_data: { metadata } }
      : { mode: "payment", payment_intent_data: { metadata } }),
    ...(hosted
      ? {
          branding_settings: CHECKOUT_LOOK,
          success_url: doneUrl,
          cancel_url: billing,
        }
      : {
          ui_mode: "elements",
          allowed_payment_method_types: ["card"],
          return_url: doneUrl,
        }),
  });
  const { url, client_secret: clientSecret } = session;
  if (hosted ? !url : !clientSecret) {
    throw new Error("Stripe returned no checkout.");
  }
  return hosted ? { url } : { clientSecret };
}

/**
 * How one of an account's checkouts stands: "open" (not paid), "complete" or
 * "expired". For when the browser can't tell if its payment went through.
 */
export async function checkoutStatus(account: Account, sessionId: string) {
  const [customer, session] = await Promise.all([
    findCustomer(account),
    getStripe().checkout.sessions.retrieve(sessionId),
  ]);
  const payer =
    typeof session.customer === "string"
      ? session.customer
      : session.customer?.id;
  if (!customer || payer !== customer) {
    throw new InputError("That checkout doesn't exist.", 404);
  }
  return session.status;
}

/** Asks Stripe, not our copy, so a second subscription can't slip through. */
async function assertNoSubscription(customer: string) {
  const stripe = getStripe();
  const [subscriptions, open] = await Promise.all([
    stripe.subscriptions.list({ customer }),
    stripe.checkout.sessions.list({ customer, status: "open", limit: 100 }),
  ]);
  const current = subscriptions.data.some(
    ({ status }) => status !== "incomplete" && status !== "incomplete_expired",
  );
  if (current) {
    throw new InputError(
      "You already have a subscription. Use Manage billing to change it.",
      409,
    );
  }
  // An older checkout left open in another tab could still be paid.
  await Promise.all(
    open.data
      .filter(({ mode }) => mode === "subscription")
      .map(({ id }) => stripe.checkout.sessions.expire(id)),
  );
}

/** Stripe's page for cancelling, changing the card and downloading invoices. */
export async function createPortal(account: Account, origin: string) {
  const stripe = getStripe();
  const customer = await findCustomer(account);
  if (!customer) throw new InputError("There's nothing to manage yet.");

  const { data } = await stripe.billingPortal.configurations.list({
    active: true,
    limit: 100,
  });
  const configuration = data.find(({ metadata }) => metadata?.app === APP);
  if (!configuration) {
    throw new InputError(
      "The billing portal isn't set up in Stripe yet (npm run stripe:setup).",
      503,
    );
  }
  const session = await stripe.billingPortal.sessions.create({
    customer,
    configuration: configuration.id,
    return_url: `${origin}/app/settings/billing`,
  });
  return session.url;
}
