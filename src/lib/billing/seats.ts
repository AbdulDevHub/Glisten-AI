import "server-only";

import { and, count, eq, gt } from "drizzle-orm";
import type Stripe from "stripe";

import { getSubscription, lockAccount, type Tx } from "@/lib/billing/account";
import { proratedCredits, seatLabel } from "@/lib/billing/costs";
import { getStripe } from "@/lib/billing/stripe";
import { syncSubscription } from "@/lib/billing/webhook";
import { db, schema } from "@/lib/db";
import { InputError } from "@/lib/errors";

/** How long a previewed price can be confirmed. */
const PREVIEW_SECONDS = 15 * 60;

/** Invites that still hold a seat. */
export function openInvites(teamId: string) {
  return and(
    eq(schema.invitation.organizationId, teamId),
    eq(schema.invitation.status, "pending"),
    gt(schema.invitation.expiresAt, new Date()),
  );
}

/** Seats taken by members and by open invites. */
export async function countUsedSeats(
  teamId: string,
  connection: Tx | typeof db = db,
) {
  const [members] = await connection
    .select({ count: count() })
    .from(schema.member)
    .where(eq(schema.member.organizationId, teamId));
  const [invites] = await connection
    .select({ count: count() })
    .from(schema.invitation)
    .where(openInvites(teamId));
  return { members: members.count, invites: invites.count };
}

export type SeatPreview = {
  /** Charged now; 0 when seats are removed. */
  dueCents: number;
  credits: number;
  /** Send this back to confirm, so the price charged is the price shown. */
  date: number;
};

/** What changing the number of seats would cost today. */
export async function previewSeats(
  teamId: string,
  seats: number,
): Promise<SeatPreview> {
  const { subscription, item, current } = await readPlan(teamId);
  const date = Math.floor(Date.now() / 1000);
  const invoice =
    seats > current && (await priceSeats(subscription, item, seats, date));
  return {
    dueCents: invoice ? invoice.amount_due : 0,
    credits: invoice ? proratedCredits(invoice.subtotal) : 0,
    date,
  };
}

/**
 * Stripe's price for going up to `seats` now. Null when it's nothing: seats
 * that were removed this month are already paid for, so they come back free.
 * (Stripe would even pay back the ones still unused.)
 */
async function priceSeats(
  subscription: Stripe.Subscription,
  item: Stripe.SubscriptionItem,
  seats: number,
  date: number,
) {
  const invoice = await getStripe().invoices.createPreview({
    customer: subscription.customer as string,
    subscription: subscription.id,
    subscription_details: {
      items: [{ id: item.id, quantity: seats }],
      proration_behavior: "always_invoice",
      proration_date: date,
    },
  });
  return invoice.subtotal > 0 ? invoice : null;
}

/**
 * Changes a team's seats. More seats are paid for now, for the rest of the
 * month; fewer cost less from the next renewal. Returns Stripe's payment page
 * when the card was declined or the bank wants approval: the seats are added
 * once that's paid.
 */
export async function changeSeats(
  teamId: string,
  { from, seats, date }: { from: number; seats: number; date: number },
): Promise<{ url?: string }> {
  const now = Math.floor(Date.now() / 1000);
  if (!(date <= now && date > now - PREVIEW_SECONDS)) {
    throw outOfDate();
  }
  return db.transaction(async (tx) => {
    await lockAccount(tx, { teamId });
    const { subscription, item, current } = await readPlan(teamId, tx);
    // A price from before a renewal is for last month.
    if (date < item.current_period_start) throw outOfDate();
    if (current !== from) {
      throw new InputError(
        `The team has ${seatLabel(current)} now. Reload the page.`,
        409,
      );
    }
    if (seats === current) throw new InputError("Pick a different number.");

    const used = await countUsedSeats(teamId, tx);
    if (seats < used.members + used.invites) {
      throw new InputError(
        `The team is using ${seatLabel(used.members + used.invites)}. Remove people or cancel invites first.`,
      );
    }

    const stripe = getStripe();
    // An earlier change that's still waiting to be paid would apply later.
    const latest = subscription.latest_invoice as Stripe.Invoice | null;
    if (subscription.pending_update && latest?.id && latest.status === "open") {
      await stripe.invoices.voidInvoice(latest.id);
    }

    const items = [{ id: item.id, quantity: seats }];
    if (
      seats < current ||
      !(await priceSeats(subscription, item, seats, date))
    ) {
      await stripe.subscriptions.update(subscription.id, {
        items,
        proration_behavior: "none",
      });
    } else {
      const updated = await stripe.subscriptions.update(subscription.id, {
        items,
        proration_behavior: "always_invoice",
        proration_date: date,
        payment_behavior: "pending_if_incomplete",
        expand: ["latest_invoice"],
      });
      if (updated.pending_update) {
        const invoice = updated.latest_invoice as Stripe.Invoice | null;
        if (invoice?.hosted_invoice_url) {
          return { url: invoice.hosted_invoice_url };
        }
        if (invoice?.id) await stripe.invoices.voidInvoice(invoice.id);
        throw new InputError(
          "The payment didn't go through. Check your card under Manage billing.",
          402,
        );
      }
    }
    await syncSubscription(tx, { teamId }, subscription.id);
    return {};
  });
}

function outOfDate() {
  return new InputError("That price is out of date. Check it again.", 409);
}

/** The team's plan, straight from Stripe. */
async function readPlan(teamId: string, connection: Tx | typeof db = db) {
  const plan = await getSubscription({ teamId }, connection);
  if (!plan) throw new InputError("The team has no plan yet.", 402);
  if (plan.status === "past_due") {
    throw new InputError(
      "The last payment failed. Update your card under Manage billing first.",
      402,
    );
  }
  const subscription = await getStripe().subscriptions.retrieve(plan.id, {
    expand: ["latest_invoice"],
  });
  const item = subscription.items.data[0];
  return { subscription, item, current: item.quantity ?? 1 };
}
