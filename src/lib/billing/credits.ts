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
  accountOf,
  getSubscription,
  lockAccount,
  ownedBy,
  type Account,
  type Tx,
} from "@/lib/billing/account";
import {
  allocateCredits,
  creditLabel,
  runCost,
  type RunAction,
} from "@/lib/billing/costs";
import { stripeIsLive } from "@/lib/billing/mode";
import { db, schema } from "@/lib/db";
import { canManageBilling } from "@/lib/roles";
import { InputError } from "@/lib/errors";
import { getRunWith } from "@/lib/keys/store";
import type { Workspace } from "@/lib/workspaces";

/** A hold older than this belongs to a run that crashed (routes end at 300 s). */
const STALE_AFTER_MS = 6 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
/** Own-key and refunded runs count too: they still cost us something. */
const MAX_RUNS_AT_ONCE = 3;
const MAX_RUNS_PER_DAY = 100;

export type TokenCount = { input: number; output: number };

/** The grants an account can spend now, in the current Stripe mode. */
function spendable(account: Account) {
  return and(
    ownedBy(schema.creditGrant, account),
    eq(schema.creditGrant.livemode, stripeIsLive()),
    gt(schema.creditGrant.remaining, 0),
    or(
      isNull(schema.creditGrant.expiresAt),
      gt(schema.creditGrant.expiresAt, new Date()),
    ),
  );
}

/** An account's runs. A person's leave out the ones they did in a team. */
function runsOf(account: Account) {
  return "teamId" in account
    ? eq(schema.usage.organizationId, account.teamId)
    : and(
        eq(schema.usage.userId, account.userId),
        isNull(schema.usage.organizationId),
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
async function releaseStale(tx: Tx, account: Account) {
  const rows = await tx
    .update(schema.usage)
    .set({ status: "refunded" })
    .where(
      and(
        runsOf(account),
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
 * person is at a limit. In a team, the credits come from the shared pool.
 */
export async function holdCredits(run: {
  workspace: Workspace;
  action: RunAction;
  runId: string;
  maxQuality: boolean;
  source: RunSource;
  model: string;
}) {
  const { userId, teamId } = run.workspace;
  const account = accountOf(run.workspace);
  return db.transaction(async (tx) => {
    // Always the person first, then the team, so two runs can't deadlock.
    await lockAccount(tx, { userId });
    if (teamId) await lockAccount(tx, account);
    await releaseStale(tx, account);
    await checkLimits(tx, userId);

    const credits =
      run.source === "credits" ? runCost(run.action, run.maxQuality) : 0;
    const grants = credits
      ? await tx
          .select()
          .from(schema.creditGrant)
          .where(spendable(account))
          .orderBy(asc(schema.creditGrant.createdAt))
      : [];
    const allocations = allocateCredits(grants, credits);
    if (!allocations) throw notEnough(run.workspace, credits, sum(grants));

    for (const { grantId, amount } of allocations) {
      await tx
        .update(schema.creditGrant)
        .set({ remaining: sql`${schema.creditGrant.remaining} - ${amount}` })
        .where(eq(schema.creditGrant.id, grantId));
    }
    const id = crypto.randomUUID();
    await tx.insert(schema.usage).values({
      id,
      userId,
      organizationId: teamId,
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
        .select({
          userId: schema.usage.userId,
          teamId: schema.usage.organizationId,
        })
        .from(schema.usage)
        .where(eq(schema.usage.id, id));
      if (!run) return;
      await lockAccount(tx, accountOf(run));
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
  workspace: Workspace,
  action: RunAction,
  maxQuality: boolean,
  source: RunSource,
) {
  if (source !== "credits") return;
  const cost = runCost(action, maxQuality);
  const { total } = await getBalance(accountOf(workspace));
  if (total < cost) throw notEnough(workspace, cost, total);
}

export async function getBalance(account: Account) {
  const grants = await db.transaction(async (tx) => {
    await lockAccount(tx, account);
    await releaseStale(tx, account);
    return tx.select().from(schema.creditGrant).where(spendable(account));
  });
  const monthly = sum(grants.filter(({ kind }) => kind === "plan"));
  const topUp = sum(grants.filter(({ kind }) => kind === "topup"));
  return { monthly, topUp, total: monthly + topUp };
}

/**
 * What pays for someone's runs in a workspace, for the line by each Run
 * button. Null when nothing can run there: a team without an active plan.
 */
export async function getPayment(workspace: Workspace) {
  const account = accountOf(workspace);
  if (workspace.teamId && !(await getSubscription(account))) return null;
  const source = await getRunWith(workspace);
  const balance = source === "credits" ? (await getBalance(account)).total : 0;
  return {
    source,
    balance,
    team: workspace.teamId !== null,
    canBuy: canManageBilling(workspace.role),
  };
}

export function listUsage(account: Account, limit = 20) {
  return db.query.usage.findMany({
    where: runsOf(account),
    orderBy: desc(schema.usage.createdAt),
    limit,
    columns: {
      id: true,
      action: true,
      source: true,
      credits: true,
      status: true,
      model: true,
      userId: true,
      createdAt: true,
    },
    with: { user: { columns: { name: true, email: true } } },
  });
}

/** Limits are per person, across all their workspaces. */
async function checkLimits(tx: Tx, userId: string) {
  // A crashed run in another workspace stays held until its balance is read.
  const fresh = new Date(Date.now() - STALE_AFTER_MS);
  const [{ running, today }] = await tx
    .select({
      running: count(
        sql`case when ${schema.usage.status} = 'held' and ${gt(schema.usage.createdAt, fresh)} then 1 end`,
      ),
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

function notEnough(
  { teamId, name, role }: Workspace,
  cost: number,
  balance: number,
) {
  const who = teamId ? `${name} has` : "you have";
  const next = canManageBilling(role)
    ? "Get more in Settings, under Billing."
    : "Ask the team's owner for more, or use your own API key.";
  return new InputError(
    `This needs ${creditLabel(cost)} and ${who} ${balance}. ${next}`,
    402,
  );
}

function sum(grants: { remaining: number }[]) {
  return grants.reduce((total, { remaining }) => total + remaining, 0);
}
