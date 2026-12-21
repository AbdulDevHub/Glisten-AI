import "server-only";

import { and, eq, gt, inArray, isNull, lt, notInArray, or } from "drizzle-orm";
import type Stripe from "stripe";

import {
  lockAccount,
  ownedBy,
  ownerColumns,
  type Account,
  type Tx,
} from "@/lib/billing/account";
import { PRO, proratedCredits, TEAM, TOP_UP } from "@/lib/billing/costs";
import { stripeIsLive } from "@/lib/billing/mode";
import { getStripe } from "@/lib/billing/stripe";
import { db, schema } from "@/lib/db";

/**
 * Applies Stripe events. Stripe can send them late, twice or out of order, so
 * each handler reads the current object from Stripe while holding the account's
 * lock, and a payment's ID can only grant credits once.
 */

/** Monthly credits outlast their period by this, in case a renewal is slow. */
const GRACE_MS = 3 * 24 * 60 * 60 * 1000;
/** Statuses that end the plan and its monthly credits. */
const ENDED = ["canceled", "unpaid", "incomplete_expired"];
/** Dispute statuses that leave us the money: a bank only asking, or a win. */
const HARMLESS = [
  "warning_needs_response",
  "warning_under_review",
  "warning_closed",
  "won",
];

export async function handleStripeEvent(event: Stripe.Event) {
  if (event.livemode !== stripeIsLive()) return;
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      return grantTopUp(event.data.object);
    case "invoice.paid":
      return grantPlanCredits(event.data.object);
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      return withAccount(event.data.object.customer, (tx, account) =>
        syncSubscription(tx, account, event.data.object.id),
      );
    case "charge.refunded":
      return removeTopUp(event.data.object);
    case "charge.dispute.created":
    case "charge.dispute.funds_withdrawn":
    case "charge.dispute.closed":
      return syncDispute(event.data.object);
  }
}

/** Runs a change for a Stripe customer under their lock; skips strangers. */
async function withAccount(
  customer: string | { id: string } | null,
  change: (tx: Tx, account: Account) => Promise<void>,
) {
  const customerId = idOf(customer);
  if (!customerId) return;
  await db.transaction(async (tx) => {
    const owner = await tx.query.billingCustomer.findFirst({
      where: eq(schema.billingCustomer.stripeCustomerId, customerId),
    });
    const account: Account | null = owner?.organizationId
      ? { teamId: owner.organizationId }
      : owner?.userId
        ? { userId: owner.userId }
        : null;
    if (!account || !(await lockAccount(tx, account))) {
      console.warn("[billing] event for an unknown customer:", customerId);
      return;
    }
    await change(tx, account);
  });
}

async function grantTopUp({ id, customer, mode }: Stripe.Checkout.Session) {
  if (mode !== "payment") return;
  await withAccount(customer, async (tx, account) => {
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
    const frozen =
      payment && charge?.disputed && (await isDisputed(payment.id));
    await tx
      .insert(schema.creditGrant)
      .values({
        id: crypto.randomUUID(),
        ...ownerColumns(account),
        livemode: session.livemode,
        kind: "topup",
        amount: TOP_UP.credits,
        remaining: TOP_UP.credits,
        expiresAt: frozen ? new Date() : null,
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
  await withAccount(customer, async (tx) => {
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

/**
 * Freezes the credits a disputed payment bought, by ending them now. A top-up
 * comes back if we win; a month of a plan is over by the time that's decided.
 */
async function syncDispute({ payment_intent }: Stripe.Dispute) {
  const paymentIntentId = idOf(payment_intent);
  if (!paymentIntentId) return;
  const stripe = getStripe();
  const { customer } = await stripe.paymentIntents.retrieve(paymentIntentId);
  await withAccount(customer, async (tx, account) => {
    const topUp = eq(schema.creditGrant.paymentIntentId, paymentIntentId);
    if (!(await isDisputed(paymentIntentId))) {
      const payment = await stripe.paymentIntents.retrieve(paymentIntentId, {
        expand: ["latest_charge"],
      });
      // A refunded top-up stays ended.
      if ((payment.latest_charge as Stripe.Charge | null)?.refunded) return;
      await tx.update(schema.creditGrant).set({ expiresAt: null }).where(topUp);
      return;
    }
    const { data: payments } = await stripe.invoicePayments.list({
      payment: { type: "payment_intent", payment_intent: paymentIntentId },
    });
    const invoices = payments.flatMap(({ invoice }) => idOf(invoice) ?? []);
    await tx
      .update(schema.creditGrant)
      .set({ expiresAt: new Date() })
      .where(
        and(
          ownedBy(schema.creditGrant, account),
          or(topUp, inArray(schema.creditGrant.stripeRef, invoices)),
          or(
            isNull(schema.creditGrant.expiresAt),
            gt(schema.creditGrant.expiresAt, new Date()),
          ),
        ),
      );
  });
}

/** Whether a dispute has taken a payment's money back, or still might. */
async function isDisputed(paymentIntentId: string) {
  const { data } = await getStripe().disputes.list({
    payment_intent: paymentIntentId,
  });
  return data.some(({ status }) => !HARMLESS.includes(status));
}

/** The same for an invoice, for when its paid event comes after the dispute. */
async function isInvoiceDisputed(invoice: string) {
  const { data } = await getStripe().invoicePayments.list({
    invoice,
    expand: ["data.payment.payment_intent.latest_charge"],
  });
  for (const { payment } of data) {
    const paid = payment.payment_intent as Stripe.PaymentIntent | undefined;
    const charge = paid?.latest_charge as Stripe.Charge | null | undefined;
    if (paid && charge?.disputed && (await isDisputed(paid.id))) return true;
  }
  return false;
}

/**
 * Gives a paid month its credits and ends the previous month's. Seats a team
 * adds mid-month get the share of a month's credits that was paid for.
 */
async function grantPlanCredits({ id, customer }: Stripe.Invoice) {
  if (!id) return;
  await withAccount(customer, async (tx, account) => {
    const invoice = await getStripe().invoices.retrieve(id);
    const subscriptionId = idOf(
      invoice.parent?.subscription_details?.subscription,
    );
    const newPeriod =
      invoice.billing_reason === "subscription_create" ||
      invoice.billing_reason === "subscription_cycle";
    const newSeats =
      "teamId" in account && invoice.billing_reason === "subscription_update";
    if (invoice.status !== "paid" || !subscriptionId) return;
    if (!newPeriod && !newSeats) return;

    await syncSubscription(tx, account, subscriptionId);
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
    const amount = newSeats
      ? proratedCredits(invoice.subtotal)
      : "teamId" in account
        ? seatsOn(invoice) * TEAM.monthlyCredits
        : PRO.monthlyCredits;
    if (amount === 0) return;

    const monthly = and(
      ownedBy(schema.creditGrant, account),
      eq(schema.creditGrant.livemode, invoice.livemode),
      eq(schema.creditGrant.kind, "plan"),
    );
    // A late event for an older month must not replace a newer one.
    const newer = await tx.query.creditGrant.findFirst({
      where: and(monthly, gt(schema.creditGrant.expiresAt, expiresAt)),
    });
    if (newer || (await isInvoiceDisputed(id))) return;

    const [granted] = await tx
      .insert(schema.creditGrant)
      .values({
        id: crypto.randomUUID(),
        ...ownerColumns(account),
        livemode: invoice.livemode,
        kind: "plan",
        amount,
        remaining: amount,
        expiresAt,
        stripeRef: id,
      })
      .onConflictDoNothing()
      .returning({ id: schema.creditGrant.id });
    if (!granted || newSeats) return;
    // Only earlier months: seats added to this one end on the same date.
    await tx
      .update(schema.creditGrant)
      .set({ expiresAt: new Date() })
      .where(
        and(
          monthly,
          gt(schema.creditGrant.expiresAt, new Date()),
          lt(schema.creditGrant.expiresAt, expiresAt),
        ),
      );
  });
}

/** The seats a month's invoice paid for. */
function seatsOn(invoice: Stripe.Invoice) {
  return invoice.lines.data
    .filter((line) => !line.parent?.subscription_item_details?.proration)
    .reduce((seats, { quantity }) => seats + (quantity ?? 0), 0);
}

/**
 * Copies a subscription from Stripe; ends monthly credits with the plan. Call
 * it with the account locked.
 */
export async function syncSubscription(tx: Tx, account: Account, id: string) {
  const subscription = await getStripe().subscriptions.retrieve(id);
  const values = {
    status: subscription.status,
    seats: subscription.items.data[0]?.quantity ?? 1,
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
      ...ownerColumns(account),
      livemode: subscription.livemode,
      plan: "teamId" in account ? "team" : "pro",
      ...values,
    })
    .onConflictDoUpdate({ target: schema.subscription.id, set: values });
  if (!ENDED.includes(subscription.status)) return;

  const another = await tx.query.subscription.findFirst({
    where: and(
      ownedBy(schema.subscription, account),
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
        ownedBy(schema.creditGrant, account),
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
