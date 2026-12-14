import "server-only";

import { and, desc, eq, inArray } from "drizzle-orm";
import Stripe from "stripe";

import { PRO, TOP_UP } from "@/lib/billing/costs";
import { stripeIsLive } from "@/lib/billing/mode";
import { db, schema } from "@/lib/db";
import { InputError } from "@/lib/projects";

/** Statuses that keep Pro. past_due means Stripe is still retrying the card. */
const PRO_STATUSES = ["active", "trialing", "past_due"];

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
  // Short, because webhooks call Stripe while holding the user's lock.
  client ??= new Stripe(key, { timeout: 10_000, maxNetworkRetries: 1 });
  return client;
}

/** The person's Pro subscription, if they have one now. */
export function getSubscription(userId: string) {
  return db.query.subscription.findFirst({
    where: and(
      eq(schema.subscription.userId, userId),
      eq(schema.subscription.livemode, stripeIsLive()),
      inArray(schema.subscription.status, PRO_STATUSES),
    ),
    orderBy: desc(schema.subscription.createdAt),
  });
}

/** Whether a finished checkout has reached us through the webhook. */
export async function purchaseArrived(userId: string, sessionId: string) {
  const topUp = await db.query.creditGrant.findFirst({
    where: and(
      eq(schema.creditGrant.userId, userId),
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
      eq(schema.creditGrant.userId, userId),
      eq(schema.creditGrant.stripeRef, invoice),
    ),
  });
  return Boolean(month);
}

async function findCustomer(userId: string) {
  const row = await db.query.billingCustomer.findFirst({
    where: and(
      eq(schema.billingCustomer.userId, userId),
      eq(schema.billingCustomer.livemode, stripeIsLive()),
    ),
  });
  return row?.stripeCustomerId;
}

async function getOrCreateCustomer(user: { id: string; email: string }) {
  const existing = await findCustomer(user.id);
  if (existing) return existing;

  const customer = await getStripe().customers.create({
    email: user.email,
    metadata: { userId: user.id },
  });
  await db
    .insert(schema.billingCustomer)
    .values({
      userId: user.id,
      livemode: customer.livemode,
      stripeCustomerId: customer.id,
    })
    .onConflictDoNothing();
  // Two requests at once: both use whichever customer was saved first.
  return (await findCustomer(user.id)) ?? customer.id;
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

export type Purchase = "pro" | "topup";

/** Starts a Stripe Checkout and returns the page to send the person to. */
export async function createCheckout(
  user: { id: string; email: string },
  purchase: Purchase,
  origin: string,
) {
  const stripe = getStripe();
  if (purchase === "topup" && !(await getSubscription(user.id))) {
    throw new InputError("Top-ups are for Pro subscribers. Subscribe first.");
  }
  const customer = await getOrCreateCustomer(user);
  if (purchase === "pro") await assertNoSubscription(customer);

  const billing = `${origin}/app/settings/billing`;
  const metadata = { userId: user.id, purchase };
  const session = await stripe.checkout.sessions.create({
    customer,
    metadata,
    line_items: [
      {
        price: await findPrice(
          purchase === "pro" ? PRO.lookupKey : TOP_UP.lookupKey,
        ),
        quantity: 1,
      },
    ],
    ...(purchase === "pro"
      ? { mode: "subscription", subscription_data: { metadata } }
      : { mode: "payment", payment_intent_data: { metadata } }),
    success_url: `${billing}?session={CHECKOUT_SESSION_ID}`,
    cancel_url: billing,
  });
  if (!session.url) throw new Error("Stripe returned no checkout page.");
  return session.url;
}

/** Asks Stripe, not our copy, so a second subscription can't slip through. */
async function assertNoSubscription(customer: string) {
  const stripe = getStripe();
  const [subscriptions, open] = await Promise.all([
    stripe.subscriptions.list({ customer }),
    stripe.checkout.sessions.list({ customer, status: "open" }),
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
export async function createPortal(userId: string, origin: string) {
  const stripe = getStripe();
  const customer = await findCustomer(userId);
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
