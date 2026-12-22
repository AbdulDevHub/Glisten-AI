/**
 * What runs cost and how credits are spent. Pure, so the pricing page, the
 * forms, the server and the tests share one set of numbers.
 */
export type RunAction = "critique" | "generate" | "tweak";

export const CREDIT_COSTS: Record<RunAction, number> = {
  critique: 1,
  generate: 2,
  tweak: 1,
};
export const MAX_QUALITY_MULTIPLIER = 2;

/** Lookup keys are how the app finds its prices in Stripe. */
export const PRO = {
  priceCents: 1200,
  monthlyCredits: 200,
  lookupKey: "glisten_pro_monthly",
};
/** Priced and credited per seat; the team shares one pool. */
export const TEAM = {
  priceCents: 2900,
  monthlyCredits: 200,
  maxSeats: 50,
  lookupKey: "glisten_team_monthly",
};
export const TOP_UP = {
  priceCents: 1000,
  credits: 100,
  lookupKey: "glisten_topup_100",
};

/** $12, $1,450, or $14.50 when there are cents. */
export function priceLabel({ priceCents }: { priceCents: number }) {
  const digits = priceCents % 100 === 0 ? 0 : 2;
  const amount = (priceCents / 100).toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  return `$${amount}`;
}

/** What a month of `credits` takes on Pro. Top-ups that aren't used up are kept. */
export function monthOnPro(credits: number) {
  const topUps = Math.max(
    0,
    Math.ceil((credits - PRO.monthlyCredits) / TOP_UP.credits),
  );
  return {
    topUps,
    left: PRO.monthlyCredits + topUps * TOP_UP.credits - credits,
    priceCents: PRO.priceCents + topUps * TOP_UP.priceCents,
  };
}

/** A whole number of seats someone can buy, or null. */
export function toSeats(value: unknown) {
  const seats = Number(value);
  return Number.isInteger(seats) && seats >= 1 && seats <= TEAM.maxSeats
    ? seats
    : null;
}

/** "1 seat", "3 seats". */
export function seatLabel(count: number) {
  return count === 1 ? "1 seat" : `${count} seats`;
}

/**
 * Credits for seats added mid-month: the same share of a month's credits as
 * the share of its price that was paid.
 */
export function proratedCredits(paidCents: number) {
  return Math.max(
    0,
    Math.round((paidCents / TEAM.priceCents) * TEAM.monthlyCredits),
  );
}

export function runCost(action: RunAction, maxQuality: boolean) {
  return CREDIT_COSTS[action] * (maxQuality ? MAX_QUALITY_MULTIPLIER : 1);
}

export function creditLabel(count: number) {
  return count === 1 ? "1 credit" : `${count} credits`;
}

export type SpendableGrant = {
  id: string;
  remaining: number;
  /** Null for top-ups, which don't expire. */
  expiresAt: Date | null;
};
export type Allocation = { grantId: string; amount: number };

/**
 * Picks which grants pay for a run: the ones that expire first, then top-ups.
 * Null when there aren't enough credits.
 */
export function allocateCredits(
  grants: SpendableGrant[],
  amount: number,
): Allocation[] | null {
  const ordered = [...grants].sort(
    (a, b) =>
      (a.expiresAt?.getTime() ?? Infinity) -
        (b.expiresAt?.getTime() ?? Infinity) || 0,
  );
  const allocations: Allocation[] = [];
  let left = amount;
  for (const grant of ordered) {
    if (left <= 0) break;
    const taken = Math.min(left, grant.remaining);
    if (taken <= 0) continue;
    allocations.push({ grantId: grant.id, amount: taken });
    left -= taken;
  }
  return left > 0 ? null : allocations;
}
