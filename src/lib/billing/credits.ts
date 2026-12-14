import "server-only";

import {
  and,
  asc,
  count,
  desc,
  eq,
  gt,
  isNull,
  lt,
  or,
  sql,
} from "drizzle-orm";

import type { RunSource } from "@/lib/ai/runner";
import {
  allocateCredits,
  creditLabel,
  runCost,
  type RunAction,
} from "@/lib/billing/costs";
import { stripeIsLive } from "@/lib/billing/mode";
import { db, schema } from "@/lib/db";
import { getRunWith } from "@/lib/keys/store";
import { InputError } from "@/lib/projects";

/** A hold older than this belongs to a run that crashed (routes end at 300 s). */
const STALE_AFTER_MS = 6 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
/** Own-key and refunded runs count too: they still cost us something. */
const MAX_RUNS_AT_ONCE = 3;
const MAX_RUNS_PER_DAY = 100;

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
export type TokenCount = { input: number; output: number };

/** Makes one person's credit changes happen one at a time. */
export async function lockUser(tx: Tx, userId: string) {
  const [row] = await tx
    .select({ id: schema.user.id })
    .from(schema.user)
    .where(eq(schema.user.id, userId))
    .for("no key update");
  return Boolean(row);
}

/** The grants this person can spend now, in the current Stripe mode. */
function spendable(userId: string) {
  return and(
    eq(schema.creditGrant.userId, userId),
    eq(schema.creditGrant.livemode, stripeIsLive()),
    gt(schema.creditGrant.remaining, 0),
    or(
      isNull(schema.creditGrant.expiresAt),
      gt(schema.creditGrant.expiresAt, new Date()),
    ),
  );
}

async function refund(tx: Tx, row: typeof schema.usage.$inferSelect) {
  for (const { grantId, amount } of row.allocations) {
    await tx
      .update(schema.creditGrant)
      .set({ remaining: sql`${schema.creditGrant.remaining} + ${amount}` })
      .where(eq(schema.creditGrant.id, grantId));
  }
}

/** Returns credits held by runs that never reported back. */
async function releaseStale(tx: Tx, userId: string) {
  const rows = await tx
    .update(schema.usage)
    .set({ status: "refunded" })
    .where(
      and(
        eq(schema.usage.userId, userId),
        eq(schema.usage.status, "held"),
        lt(schema.usage.createdAt, new Date(Date.now() - STALE_AFTER_MS)),
      ),
    )
    .returning();
  for (const row of rows) await refund(tx, row);
}

/**
 * Takes a run's credits before any AI call and returns the usage ID for
 * settleUsage. Throws an InputError when there aren't enough credits or the
 * person is at a limit.
 */
export async function holdCredits(run: {
  userId: string;
  action: RunAction;
  runId: string;
  maxQuality: boolean;
  source: RunSource;
  model: string;
}) {
  return db.transaction(async (tx) => {
    await lockUser(tx, run.userId);
    await releaseStale(tx, run.userId);
    await checkLimits(tx, run.userId);

    const credits =
      run.source === "credits" ? runCost(run.action, run.maxQuality) : 0;
    const grants = credits
      ? await tx
          .select()
          .from(schema.creditGrant)
          .where(spendable(run.userId))
          .orderBy(asc(schema.creditGrant.createdAt))
      : [];
    const allocations = allocateCredits(grants, credits);
    if (!allocations) throw notEnough(credits, sum(grants));

    for (const { grantId, amount } of allocations) {
      await tx
        .update(schema.creditGrant)
        .set({ remaining: sql`${schema.creditGrant.remaining} - ${amount}` })
        .where(eq(schema.creditGrant.id, grantId));
    }
    const id = crypto.randomUUID();
    await tx.insert(schema.usage).values({
      id,
      userId: run.userId,
      action: run.action,
      runId: run.runId,
      source: run.source,
      credits,
      allocations,
      model: run.model,
      createdAt: new Date(),
    });
    return id;
  });
}

/**
 * Ends a hold: `kept` charges it, `refunded` gives the credits back. Only the
 * first call counts. Never throws: an unsettled hold is refunded later.
 */
export async function settleUsage(
  id: string,
  status: "kept" | "refunded",
  details: { model?: string; tokens?: TokenCount } = {},
) {
  try {
    await db.transaction(async (tx) => {
      const [run] = await tx
        .select({ userId: schema.usage.userId })
        .from(schema.usage)
        .where(eq(schema.usage.id, id));
      if (!run) return;
      await lockUser(tx, run.userId);
      const [row] = await tx
        .update(schema.usage)
        .set({
          status,
          model: details.model,
          inputTokens: details.tokens?.input,
          outputTokens: details.tokens?.output,
        })
        .where(and(eq(schema.usage.id, id), eq(schema.usage.status, "held")))
        .returning();
      if (row && status === "refunded") await refund(tx, row);
    });
  } catch (error) {
    console.error("[billing] couldn't settle a run:", error);
  }
}

/** An early check, so a run that can't be paid for is never queued. */
export async function assertCanPay(
  userId: string,
  action: RunAction,
  maxQuality: boolean,
  source: RunSource,
) {
  if (source !== "credits") return;
  const cost = runCost(action, maxQuality);
  const { total } = await getBalance(userId);
  if (total < cost) throw notEnough(cost, total);
}

export async function getBalance(userId: string) {
  const grants = await db.transaction(async (tx) => {
    await lockUser(tx, userId);
    await releaseStale(tx, userId);
    return tx.select().from(schema.creditGrant).where(spendable(userId));
  });
  const monthly = sum(grants.filter(({ kind }) => kind === "plan"));
  const topUp = sum(grants.filter(({ kind }) => kind === "topup"));
  return { monthly, topUp, total: monthly + topUp };
}

/** What pays for someone's runs, for the line by each Run button. */
export async function getPayment(userId: string) {
  const source = await getRunWith(userId);
  const balance = source === "credits" ? (await getBalance(userId)).total : 0;
  return { source, balance };
}

export function listUsage(userId: string, limit = 20) {
  return db.query.usage.findMany({
    where: eq(schema.usage.userId, userId),
    orderBy: desc(schema.usage.createdAt),
    limit,
    columns: {
      id: true,
      action: true,
      source: true,
      credits: true,
      status: true,
      model: true,
      createdAt: true,
    },
  });
}

async function checkLimits(tx: Tx, userId: string) {
  const [{ running, today }] = await tx
    .select({
      running: count(sql`case when ${schema.usage.status} = 'held' then 1 end`),
      today: count(),
    })
    .from(schema.usage)
    .where(
      and(
        eq(schema.usage.userId, userId),
        gt(schema.usage.createdAt, new Date(Date.now() - DAY_MS)),
      ),
    );
  if (running >= MAX_RUNS_AT_ONCE) {
    throw new InputError(
      `You have ${running} runs in progress. Wait for one to finish.`,
      429,
    );
  }
  if (today >= MAX_RUNS_PER_DAY) {
    throw new InputError(
      `You've reached the limit of ${MAX_RUNS_PER_DAY} runs a day. Try again tomorrow.`,
      429,
    );
  }
}

function notEnough(cost: number, balance: number) {
  return new InputError(
    `This needs ${creditLabel(cost)} and you have ${balance}. Get more in Settings, under Billing.`,
    402,
  );
}

function sum(grants: { remaining: number }[]) {
  return grants.reduce((total, { remaining }) => total + remaining, 0);
}
