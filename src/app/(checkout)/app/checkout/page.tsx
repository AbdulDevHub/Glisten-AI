import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PiArrowLeft } from "react-icons/pi";

import Checkout, { type Order } from "@/components/checkout/Checkout";
import { quietButtonClass } from "@/components/critic/styles";
import { dust, starPath } from "@/components/pricing/geometry";
import WordMark from "@/components/WordMark";
import { settings } from "@/content/app";
import { canBuy } from "@/lib/ai/access";
import { accountOf, getSubscription } from "@/lib/billing/account";
import {
  CREDIT_COSTS,
  priceLabel,
  PRO,
  seatLabel,
  TEAM,
  TOP_UP,
  toSeats,
} from "@/lib/billing/costs";
import { stripeIsLive } from "@/lib/billing/mode";
import { canManageBilling } from "@/lib/roles";
import { requireSession } from "@/lib/session";
import { findWorkspace } from "@/lib/workspaces";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false },
};

const BILLING = "/app/settings/billing";
const DUST = dust(150, 1440, 900);

/**
 * Pays for a plan or a pack of credits. It has no menu, so nothing pulls people
 * away. The API checks the same things again before it opens a payment.
 */
export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { buy, team, seats: wanted } = await searchParams;
  const { user } = await requireSession(BILLING);
  const workspace = await findWorkspace(
    user.id,
    typeof team === "string" ? team : null,
  );
  if (
    !workspace ||
    !canManageBilling(workspace.role) ||
    !canBuy(user.email) ||
    (buy !== "plan" && buy !== "topup")
  ) {
    redirect(BILLING);
  }
  const { teamId } = workspace;
  const seats = teamId && buy === "plan" ? toSeats(wanted) : 1;
  const plan = await getSubscription(accountOf(workspace));
  // A plan is bought once; credits come on top of one.
  if (!seats || (buy === "plan") === Boolean(plan)) redirect(BILLING);

  const order: Order = {
    teamId,
    purchase: buy,
    seats,
    ...(buy === "topup"
      ? topUpOrder(teamId ? workspace.name : null)
      : teamId
        ? teamOrder(workspace.name, seats)
        : PRO_ORDER),
  };

  return (
    <main className="relative isolate overflow-hidden px-4 md:px-6">
      <svg
        aria-hidden
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 -z-10 size-full bg-[radial-gradient(60rem_40rem_at_78%_30%,rgba(45,62,170,0.38),transparent)] fill-blue-100/25"
      >
        {DUST.map(({ x, y, size }) => (
          <path
            key={`${x},${y}`}
            d={starPath(size)}
            transform={`translate(${x} ${y})`}
          />
        ))}
      </svg>
      <div className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col">
        <header className="flex items-center justify-between gap-4 pt-6">
          <WordMark />
          <Link
            href={BILLING}
            className={`${quietButtonClass} inline-flex items-center gap-2`}
          >
            <PiArrowLeft aria-hidden />
            Back to Billing
          </Link>
        </header>
        {!stripeIsLive() && (
          <p className="mt-6 rounded-2xl border border-yellow-200/30 bg-yellow-100/5 px-4 py-3 text-sm text-yellow-100">
            {settings.testMode}
          </p>
        )}
        {/* The key gives every order its own payment, even going back. */}
        <Checkout key={`${teamId}:${buy}:${seats}`} order={order} />
      </div>
    </main>
  );
}

type Wording = Omit<Order, "teamId" | "purchase" | "seats">;

/** "200 critiques, or 100 pages or components" */
function runs(credits: number) {
  const count = (cost: number) =>
    Math.floor(credits / cost).toLocaleString("en-US");
  return `${count(CREDIT_COSTS.critique)} critiques, or ${count(CREDIT_COSTS.generate)} pages or components`;
}

const renews = (price: string) =>
  `Renews at ${price} every month until you cancel, which you can do any time in Billing.`;

const PRO_ORDER: Wording = {
  title: "Subscribe to Pro",
  thanks: "Welcome to Pro",
  price: priceLabel(PRO),
  per: "per month",
  details: [
    `${PRO.monthlyCredits} credits every month`,
    `Enough for ${runs(PRO.monthlyCredits)}`,
    "No API key needed",
    "Cancel any time and keep the month you paid for",
  ],
  action: "Subscribe",
  terms: renews(priceLabel(PRO)),
};

function teamOrder(name: string, seats: number): Wording {
  const price = priceLabel({ priceCents: seats * TEAM.priceCents });
  const credits = seats * TEAM.monthlyCredits;
  return {
    title: `Subscribe ${name} to Team`,
    thanks: `${name} Is on Team`,
    price,
    per: "per month",
    details: [
      `${seatLabel(seats)} at ${priceLabel(TEAM)} each`,
      `${credits.toLocaleString("en-US")} credits every month, shared by everyone`,
      `Enough for ${runs(credits)}`,
      "Cancel any time and keep the month you paid for",
    ],
    action: "Subscribe",
    terms: renews(price),
  };
}

function topUpOrder(team: string | null): Wording {
  return {
    title: `Buy ${TOP_UP.credits} Credits`,
    thanks: `${TOP_UP.credits} More Credits`,
    price: priceLabel(TOP_UP),
    per: "once",
    details: [
      ...(team ? [`Shared by everyone in ${team}`] : []),
      `Enough for ${runs(TOP_UP.credits)}`,
      "They don't expire",
      "Your monthly credits are used first",
    ],
    action: "Buy",
    terms: "This is a single payment.",
  };
}
