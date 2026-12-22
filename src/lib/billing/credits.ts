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
  ne,
  notInArray,
  or,
  sql,
} from "drizzle-orm";

import { approvedEmails, canBuy } from "@/lib/ai/access";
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
import { IMAGES, LIMITS } from "@/lib/billing/limits";
import { stripeIsLive } from "@/lib/billing/mode";
import { db, schema } from "@/lib/db";
import { canManageBilling } from "@/lib/roles";
import { InputError } from "@/lib/errors";
import { getRunWith } from "@/lib/keys/store";
import type { Workspace } from "@/lib/workspaces";

/** A hold older than this belongs to a run that crashed (routes end at 300 s). */
export const STALE_AFTER_MS = 6 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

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
  /** How many images it will store. */
  images: number;
}) {
  const { userId, teamId } = run.workspace;
  const account = accountOf(run.workspace);
  return db.transaction(async (tx) => {
    // Always the person first, then the team, so two runs can't deadlock.
    await lockAccount(tx, { userId });
    if (teamId) await lockAccount(tx, account);
    const person = await tx.query.user.findFirst({
      where: eq(schema.user.id, userId),
      columns: { email: true },
    });
    if (!person) throw new InputError("Your account was deleted.", 401);
    await releaseStale(tx, account);
    await checkLimits(tx, { userId, email: person.email, ...run });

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
    if (!allocations) {
      throw notEnough(run.workspace, person.email, credits, sum(grants));
    }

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
      images: run.images,
      allocations,
      model: run.model,
      createdAt: new Date(),
    });
    return id;
  });
}

/**
 * Continues the hold made when a run was queued, as it starts. Null when that
 * has expired or the person has changed what pays; then it needs a new one.
 */
export async function takeHold(runId: string, source: RunSource) {
  const [hold] = await db
    .update(schema.usage)
    .set({ createdAt: new Date() })
    .where(
      and(
        eq(schema.usage.runId, runId),
        eq(schema.usage.source, source),
        eq(schema.usage.status, "held"),
      ),
    )
    .returning({ id: schema.usage.id });
  return hold?.id ?? null;
}

/** Gives back what a queued run was holding, because it won't start. */
export async function dropHold(runId: string) {
  const holds = await db.query.usage.findMany({
    where: and(eq(schema.usage.runId, runId), eq(schema.usage.status, "held")),
    columns: { id: true },
  });
  for (const { id } of holds) await settleUsage(id, "refunded");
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
      // Neither is left when someone deleted their account during a run.
      if (run.teamId) await lockAccount(tx, { teamId: run.teamId });
      else if (run.userId) await lockAccount(tx, { userId: run.userId });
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
export async function getPayment(workspace: Workspace, email: string) {
  const account = accountOf(workspace);
  if (workspace.teamId && !(await getSubscription(account))) return null;
  const source = await getRunWith(workspace);
  const balance = source === "credits" ? (await getBalance(account)).total : 0;
  const team = workspace.teamId !== null;
  const mayBuy = canBuy(email) && canManageBilling(workspace.role);
  return {
    source,
    balance,
    team,
    canBuy: mayBuy,
    /** Their own key is the only way this person can run anything here. */
    needsKey: !team && !mayBuy && source === "credits" && balance === 0,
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

/**
 * Own-key and refunded runs count too: they still cost us something. Limits
 * are per person, across all their workspaces; free accounts also share some.
 */
async function checkLimits(
  tx: Tx,
  run: { userId: string; email: string; action: RunAction; images: number },
) {
  const free = !canBuy(run.email);
  const website = run.images === IMAGES.website;
  // A crashed run in another workspace stays held until its balance is read.
  const fresh = new Date(Date.now() - STALE_AFTER_MS);
  const [own] = await tx
    .select({
      running: count(
        sql`case when ${schema.usage.status} = 'held' and ${gt(schema.usage.createdAt, fresh)} then 1 end`,
      ),
      ...usedToday,
    })
    .from(schema.usage)
    .where(and(eq(schema.usage.userId, run.userId), inLastDay()));
  if (own.running >= LIMITS.runsAtOnce) {
    throw limit(
      `You have ${own.running} runs in progress. Wait for one to finish.`,
    );
  }
  const perDay = free ? LIMITS.free.runsPerDay : LIMITS.runsPerDay;
  if (own.runs >= perDay) {
    throw limit(
      `You've reached the limit of ${perDay} runs a day. Try again tomorrow.`,
    );
  }
  if (!free) return;

  if (website && own.websites >= LIMITS.free.websitesPerDay) {
    throw limit(
      `You've reached the limit of ${LIMITS.free.websitesPerDay} websites a day. Upload a screenshot instead, or try again tomorrow.`,
    );
  }
  if (run.action === "critique") {
    const [saved] = await tx
      .select({ count: count() })
      .from(schema.critique)
      .where(
        and(
          eq(schema.critique.userId, run.userId),
          ne(schema.critique.status, "failed"),
        ),
      );
    if (saved.count >= LIMITS.free.savedCritiques) {
      throw limit(
        `You've saved ${saved.count} critiques, the most a free account can keep. Delete some to make room.`,
      );
    }
  }
  await checkSharedLimits(tx, run.images);
}

/** What all free accounts use together. One at a time, so it can't overshoot. */
async function checkSharedLimits(tx: Tx, images: number) {
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtext('glisten_free_runs'))`,
  );
  const [all] = await tx
    .select(usedToday)
    .from(schema.usage)
    .leftJoin(schema.user, eq(schema.user.id, schema.usage.userId))
    .where(
      and(
        inLastDay(),
        or(
          isNull(schema.usage.userId),
          notInArray(sql`lower(${schema.user.email})`, approvedEmails()),
        ),
      ),
    );
  const { together } = LIMITS;
  if (all.runs >= together.runsPerDay) {
    throw limit(
      "Glisten has reached today's limit for free accounts. Try again tomorrow.",
    );
  }
  if (images === 0) return;
  if (images === IMAGES.website && all.websites >= together.websitesPerDay) {
    throw limit(
      "Glisten has reached today's limit for capturing websites. Upload a screenshot instead.",
    );
  }
  const [shots] = await tx
    .select({ count: count() })
    .from(schema.critiqueImage);
  const [references] = await tx
    .select({ count: count(schema.generationVersion.referencePathname) })
    .from(schema.generationVersion);
  if (
    all.images + images > together.imagesPerDay ||
    shots.count + references.count + images > together.savedImages
  ) {
    throw limit(
      "Glisten can't store more images for free accounts right now. Try again tomorrow.",
    );
  }
}

const usedToday = {
  runs: count(),
  websites: count(
    sql`case when ${schema.usage.images} >= ${IMAGES.website} then 1 end`,
  ),
  images: sql<number>`coalesce(sum(${schema.usage.images}), 0)`.mapWith(Number),
};

function inLastDay() {
  return gt(schema.usage.createdAt, new Date(Date.now() - DAY_MS));
}

function limit(message: string) {
  return new InputError(message, 429);
}

function notEnough(
  { teamId, name, role }: Workspace,
  email: string,
  cost: number,
  balance: number,
) {
  if (!teamId && !canBuy(email)) {
    return new InputError(
      "Add your own Claude, OpenAI or Gemini key in Settings to run this.",
      402,
    );
  }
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
