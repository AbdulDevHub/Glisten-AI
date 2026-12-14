import "server-only";

import { and, eq, gt, inArray, isNull, lte, notInArray, or } from "drizzle-orm";
import type Stripe from "stripe";

import { PRO, TOP_UP } from "@/lib/billing/costs";
import { lockUser, type Tx } from "@/lib/billing/credits";
import { stripeIsLive } from "@/lib/billing/mode";
import { getStripe } from "@/lib/billing/stripe";
import { db, schema } from "@/lib/db";

/**
 * Applies Stripe events. Stripe can send them late, twice or out of order, so
 * each handler reads the current object from Stripe while holding the user's
 * lock, and a payment's ID can only grant credits once.
 */

/** Monthly credits outlast their period by this, in case a renewal is slow. */
const GRACE_MS = 3 * 24 * 60 * 60 * 1000;
/** Statuses that end the plan and its monthly credits. */
const ENDED = ["canceled", "unpaid", "incomplete_expired"];

export async function handleStripeEvent(event: Stripe.Event) {
  if (event.livemode !== stripeIsLive()) return;
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      return grantTopUp(event.data.object);
    case "invoice.paid":
      return grantMonth(event.data.object);
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      return withUser(event.data.object.customer, (tx, userId) =>
        syncSubscription(tx, userId, event.data.object.id),
      );
    case "charge.refunded":
      return removeTopUp(event.data.object);
  }
}

/** Runs a change for a Stripe customer under their lock; skips strangers. */
async function withUser(
  customer: string | { id: string } | null,
  change: (tx: Tx, userId: string) => Promise<void>,
) {
  const customerId = idOf(customer);
  if (!customerId) return;
  await db.transaction(async (tx) => {
    const owner = await tx.query.billingCustomer.findFirst({
      where: eq(schema.billingCustomer.stripeCustomerId, customerId),
    });
    if (!owner || !(await lockUser(tx, owner.userId))) {
      console.warn("[billing] event for an unknown customer:", customerId);
      return;
    }
    await change(tx, owner.userId);
  });
}

async function grantTopUp({ id, customer, mode }: Stripe.Checkout.Session) {
  if (mode !== "payment") return;
  await withUser(customer, async (tx, userId) => {
    const session = await getStripe().checkout.sessions.retrieve(id, {
      expand: ["payment_intent.latest_charge"],
    });
    const payment = session.payment_intent as Stripe.PaymentIntent | null;
    const charge = payment?.latest_charge as Stripe.Charge | null | undefined;
    if (
      session.metadata?.purchase !== "topup" ||
      session.payment_status !== "paid" ||
      charge?.refunded
    ) {
      return;
    }
    await tx
      .insert(schema.creditGrant)
      .values({
        id: crypto.randomUUID(),
        userId,
        livemode: session.livemode,
        kind: "topup",
        amount: TOP_UP.credits,
        remaining: TOP_UP.credits,
        stripeRef: id,
        paymentIntentId: payment?.id,
      })
      .onConflictDoNothing();
  });
}

/** A fully refunded top-up loses whatever is left of its credits. */
async function removeTopUp({ customer, payment_intent }: Stripe.Charge) {
  const paymentIntentId = idOf(payment_intent);
  if (!paymentIntentId) return;
  await withUser(customer, async (tx) => {
    const payment = await getStripe().paymentIntents.retrieve(paymentIntentId, {
      expand: ["latest_charge"],
    });
    if (!(payment.latest_charge as Stripe.Charge | null)?.refunded) return;
    await tx
      .update(schema.creditGrant)
      .set({ remaining: 0, expiresAt: new Date() })
      .where(eq(schema.creditGrant.paymentIntentId, paymentIntentId));
  });
}

/** Gives a paid month its credits and ends the previous month's. */
async function grantMonth({ id, customer }: Stripe.Invoice) {
  if (!id) return;
  await withUser(customer, async (tx, userId) => {
    const invoice = await getStripe().invoices.retrieve(id);
    const subscriptionId = idOf(
      invoice.parent?.subscription_details?.subscription,
    );
    const newPeriod =
      invoice.billing_reason === "subscription_create" ||
      invoice.billing_reason === "subscription_cycle";
    if (invoice.status !== "paid" || !subscriptionId || !newPeriod) return;

    await syncSubscription(tx, userId, subscriptionId);
    const ended = await tx.query.subscription.findFirst({
      where: and(
        eq(schema.subscription.id, subscriptionId),
        inArray(schema.subscription.status, ENDED),
      ),
    });
    if (ended) return;

    const periodEnd = Math.max(
      ...invoice.lines.data.map(({ period }) => period.end),
    );
    const expiresAt = new Date(periodEnd * 1000 + GRACE_MS);
    const monthly = and(
      eq(schema.creditGrant.userId, userId),
      eq(schema.creditGrant.livemode, invoice.livemode),
      eq(schema.creditGrant.kind, "plan"),
    );
    // A late event for an older month must not replace a newer one.
    const newer = await tx.query.creditGrant.findFirst({
      where: and(monthly, gt(schema.creditGrant.expiresAt, expiresAt)),
    });
    if (newer) return;

    const [granted] = await tx
      .insert(schema.creditGrant)
      .values({
        id: crypto.randomUUID(),
        userId,
        livemode: invoice.livemode,
        kind: "plan",
        amount: PRO.monthlyCredits,
        remaining: PRO.monthlyCredits,
        expiresAt,
        stripeRef: id,
      })
      .onConflictDoNothing()
      .returning({ id: schema.creditGrant.id });
    if (!granted) return;
    await tx
      .update(schema.creditGrant)
      .set({ expiresAt: new Date() })
      .where(
        and(
          monthly,
          notInArray(schema.creditGrant.id, [granted.id]),
          gt(schema.creditGrant.expiresAt, new Date()),
          lte(schema.creditGrant.expiresAt, expiresAt),
        ),
      );
  });
}

/** Copies a subscription from Stripe; ends monthly credits with the plan. */
async function syncSubscription(tx: Tx, userId: string, id: string) {
  const subscription = await getStripe().subscriptions.retrieve(id);
  const values = {
    status: subscription.status,
    periodEnd: new Date(
      Math.max(
        ...subscription.items.data.map((item) => item.current_period_end),
      ) * 1000,
    ),
    // Cancelling in the portal sets either field, depending on its settings.
    cancelAtPeriodEnd:
      subscription.cancel_at_period_end || subscription.cancel_at !== null,
  };
  await tx
    .insert(schema.subscription)
    .values({
      id,
      userId,
      livemode: subscription.livemode,
      plan: "pro",
      ...values,
    })
    .onConflictDoUpdate({ target: schema.subscription.id, set: values });
  if (!ENDED.includes(subscription.status)) return;

  const another = await tx.query.subscription.findFirst({
    where: and(
      eq(schema.subscription.userId, userId),
      eq(schema.subscription.livemode, subscription.livemode),
      notInArray(schema.subscription.status, [...ENDED, "incomplete"]),
    ),
  });
  if (another) return;
  await tx
    .update(schema.creditGrant)
    .set({ expiresAt: new Date() })
    .where(
      and(
        eq(schema.creditGrant.userId, userId),
        eq(schema.creditGrant.livemode, subscription.livemode),
        eq(schema.creditGrant.kind, "plan"),
        or(
          isNull(schema.creditGrant.expiresAt),
          gt(schema.creditGrant.expiresAt, new Date()),
        ),
      ),
    );
}

function idOf(value: string | { id: string } | null | undefined) {
  return typeof value === "string" ? value : value?.id;
}
