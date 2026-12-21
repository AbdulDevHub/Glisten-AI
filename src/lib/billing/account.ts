import "server-only";

import { and, desc, eq, inArray, notInArray } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";

import { stripeIsLive } from "@/lib/billing/mode";
import { db, schema } from "@/lib/db";

/** Who owns a plan and its credits: one person, or a team. */
export type Account = { userId: string } | { teamId: string };

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Statuses that keep a plan. past_due means Stripe is retrying the card. */
const PLAN_STATUSES = ["active", "trialing", "past_due"];

/** The account that pays for work done in a workspace. */
export function accountOf({
  userId,
  teamId,
}: {
  userId: string;
  teamId: string | null;
}): Account {
  return teamId ? { teamId } : { userId };
}

/** Matches an account's rows in a billing table. */
export function ownedBy(
  table: { userId: AnyPgColumn; organizationId: AnyPgColumn },
  account: Account,
) {
  return "teamId" in account
    ? eq(table.organizationId, account.teamId)
    : eq(table.userId, account.userId);
}

/** The owner columns for a new row in a billing table. */
export function ownerColumns(account: Account) {
  return "teamId" in account
    ? { organizationId: account.teamId }
    : { userId: account.userId };
}

/**
 * Makes changes to one account's credits, plan and seats happen one at a time.
 * False when the person or team no longer exists.
 */
export async function lockAccount(tx: Tx, account: Account) {
  const [row] =
    "teamId" in account
      ? await tx
          .select({ id: schema.organization.id })
          .from(schema.organization)
          .where(eq(schema.organization.id, account.teamId))
          .for("no key update")
      : await tx
          .select({ id: schema.user.id })
          .from(schema.user)
          .where(eq(schema.user.id, account.userId))
          .for("no key update");
  return Boolean(row);
}

/** Whether an account has ever paid for a plan, so it has invoices to see. */
export async function hasHadPlan(account: Account) {
  const plan = await db.query.subscription.findFirst({
    where: and(
      ownedBy(schema.subscription, account),
      eq(schema.subscription.livemode, stripeIsLive()),
      notInArray(schema.subscription.status, [
        "incomplete",
        "incomplete_expired",
      ]),
    ),
    columns: { id: true },
  });
  return Boolean(plan);
}

/** The account's current plan (Pro for a person, Team for a team), if any. */
export function getSubscription(
  account: Account,
  connection: Tx | typeof db = db,
) {
  return connection.query.subscription.findFirst({
    where: and(
      ownedBy(schema.subscription, account),
      eq(schema.subscription.livemode, stripeIsLive()),
      inArray(schema.subscription.status, PLAN_STATUSES),
    ),
    orderBy: desc(schema.subscription.createdAt),
  });
}
