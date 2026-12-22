import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";
import { PiMagicWand, PiMagnifyingGlass } from "react-icons/pi";

import BillingButton from "@/components/billing/BillingButton";
import SkyPanel from "@/components/app/SkyPanel";
import PurchaseStatus from "@/components/billing/PurchaseStatus";
import { ChangeSeats, ChooseSeats } from "@/components/billing/Seats";
import CheckoutLink from "@/components/checkout/CheckoutLink";
import CreditStars, { creditsPerStar } from "@/components/billing/CreditStars";
import {
  cardClass,
  panelClass,
  sectionTitleClass,
} from "@/components/critic/styles";
import { starPath } from "@/components/pricing/geometry";
import { textLinkClass } from "@/components/textLink";
import Notice from "@/components/Notice";
import { settings, team as teamCopy } from "@/content/app";
import { canBuy as isBuyer } from "@/lib/ai/access";
import { modelName } from "@/lib/ai/models";
import { accountOf, getSubscription, hasHadPlan } from "@/lib/billing/account";
import { priceLabel, PRO, seatLabel, TEAM, TOP_UP } from "@/lib/billing/costs";
import { getBalance, listUsage } from "@/lib/billing/credits";
import { stripeIsLive } from "@/lib/billing/mode";
import { countUsedSeats } from "@/lib/billing/seats";
import { purchaseArrived } from "@/lib/billing/stripe";
import { canManageBilling } from "@/lib/roles";
import { requireSession } from "@/lib/session";
import { getWorkspace, personName, type Workspace } from "@/lib/workspaces";

export const metadata: Metadata = { title: "Billing" };

const date = (value: Date) =>
  value.toLocaleDateString("en", { dateStyle: "medium" });

const actions = {
  critique: "Critique",
  generate: "Generation",
  tweak: "Tweak",
};

type Plan = Awaited<ReturnType<typeof getSubscription>>;

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ session?: string }>;
}) {
  const { user } = await requireSession("/app/settings/billing");
  const workspace = await getWorkspace();
  const { teamId, role } = workspace;
  const { session } = await searchParams;
  const account = accountOf(workspace);
  // An owner can always manage or cancel a plan, even if they can't buy one.
  const isOwner = canManageBilling(role);
  const canBuy = isBuyer(user.email) && isOwner;
  const balance = await getBalance(account);
  const plan = await getSubscription(account);
  const pastPlan = isOwner && !plan && (await hasHadPlan(account));
  if (!canBuy && !teamId && !plan && !pastPlan) {
    return <Notice>{settings.closed}</Notice>;
  }
  const [usage, arrived] = await Promise.all([
    listUsage(account),
    session ? purchaseArrived(account, session) : false,
  ]);
  const perStar = creditsPerStar(balance.total);

  return (
    <>
      {session && <PurchaseStatus arrived={arrived} />}
      {isOwner && !stripeIsLive() && (
        <p className="mb-4 rounded-2xl border border-yellow-200/30 bg-yellow-100/5 px-4 py-3 text-sm text-yellow-100">
          {settings.testMode}
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className={panelClass}>
          <h2 className={sectionTitleClass}>Plan</h2>
          {teamId ? (
            <TeamPlan
              teamId={teamId}
              plan={plan}
              isOwner={isOwner}
              canBuy={canBuy}
            />
          ) : (
            <ProPlan plan={plan} canBuy={canBuy} />
          )}
          {pastPlan && (
            <div className="mt-8 border-t border-slate-100/10 pt-6">
              <p className="mb-3 text-slate-300">
                Your last plan has ended. Its invoices are still on Stripe.
              </p>
              <BillingButton teamId={teamId}>View past invoices</BillingButton>
            </div>
          )}
        </div>

        <SkyPanel className="flex flex-col p-6 md:p-8">
          <h2 className={sectionTitleClass}>
            {teamId ? "Shared Credits" : "Credits"}
          </h2>
          <div className="mt-4 flex items-center justify-between gap-4">
            <p className="text-7xl font-medium tabular-nums leading-none tracking-[-0.05em]">
              {balance.total}
            </p>
            <CreditStars
              monthly={balance.monthly}
              topUp={balance.topUp}
              className="w-1/2 max-w-52"
            />
          </div>
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-blue-50">
            <CreditKind className="fill-[#ffd057]">
              {balance.monthly} monthly
            </CreditKind>
            <CreditKind className="fill-blue-100">
              {balance.topUp} from top-ups
            </CreditKind>
          </ul>
          <p className="mt-2 text-pretty text-sm text-blue-100/80">
            Monthly credits are used first.
            {perStar > 1 && ` Each star is up to ${perStar} credits.`}
          </p>
          {plan && canBuy && (
            <div className="mt-auto pt-6">
              <CheckoutLink teamId={teamId} purchase="topup">
                Buy {TOP_UP.credits} credits for {priceLabel(TOP_UP)}
              </CheckoutLink>
            </div>
          )}
        </SkyPanel>
      </div>

      <UsageList usage={usage} workspace={workspace} />
    </>
  );
}

function ProPlan({ plan, canBuy }: { plan: Plan; canBuy: boolean }) {
  if (!plan) {
    return (
      <>
        <p className="mt-4 text-pretty text-slate-300">
          You&apos;re not subscribed. Pro is {priceLabel(PRO)} per month and
          includes {PRO.monthlyCredits} credits every month. Or{" "}
          <Link href="/app/settings/keys" className={textLinkClass}>
            use your own API key
          </Link>{" "}
          for free.
        </p>
        {canBuy ? (
          <div className="mt-6">
            <CheckoutLink teamId={null} purchase="plan">
              Subscribe to Pro
            </CheckoutLink>
          </div>
        ) : (
          <p className="mt-4 text-pretty text-slate-300">
            Plans aren&apos;t on sale yet, so you can&apos;t subscribe for now.
          </p>
        )}
      </>
    );
  }
  return (
    <>
      <PlanPrice name="Pro">{priceLabel(PRO)} per month</PlanPrice>
      <PlanDate plan={plan} name="Pro" />
      <div className="mt-6">
        <BillingButton teamId={null}>Manage billing</BillingButton>
      </div>
    </>
  );
}

async function TeamPlan({
  teamId,
  plan,
  isOwner,
  canBuy,
}: {
  teamId: string;
  plan: Plan;
  isOwner: boolean;
  canBuy: boolean;
}) {
  const { members, invites } = await countUsedSeats(teamId);
  const used = members + invites;
  if (!plan) {
    return (
      <>
        <p className="mt-4 text-pretty text-slate-300">{teamCopy.readOnly}</p>
        {canBuy ? (
          <>
            <p className="mt-3 text-slate-300">
              Team is {priceLabel(TEAM)} per seat each month. Every seat adds{" "}
              {TEAM.monthlyCredits} credits a month to a pool everyone shares.
            </p>
            <ChooseSeats teamId={teamId} used={used} />
          </>
        ) : (
          <p className="mt-4 text-pretty text-slate-300">
            {isOwner
              ? "Plans aren't on sale yet, so this team can't subscribe for now."
              : "Only the team's owner can subscribe."}
          </p>
        )}
      </>
    );
  }
  return (
    <>
      <PlanPrice name="Team">
        {seatLabel(plan.seats)} at {priceLabel(TEAM)} per month each
      </PlanPrice>
      <p className="mt-1 text-pretty text-slate-300">
        {used} in use{invites > 0 && `, ${invites} of them by open invites`}.
      </p>
      <PlanDate plan={plan} name="the team's plan" />
      {isOwner ? (
        <>
          {canBuy && (
            <ChangeSeats
              // Starts again from the new number after a change.
              key={plan.seats}
              teamId={teamId}
              seats={plan.seats}
              renews={date(plan.periodEnd)}
            />
          )}
          <div className="mt-6">
            <BillingButton teamId={teamId}>Manage billing</BillingButton>
          </div>
        </>
      ) : (
        <p className="mt-4 text-pretty text-slate-300">
          Only the team&apos;s owner can change seats and billing.
        </p>
      )}
    </>
  );
}

function CreditKind({
  className,
  children,
}: {
  className: string;
  children: React.ReactNode;
}) {
  return (
    <li className="flex items-center gap-2">
      <svg aria-hidden viewBox="-8 -8 16 16" className="size-4">
        <path d={starPath(8)} className={className} />
      </svg>
      {children}
    </li>
  );
}

function PlanPrice({
  name,
  children,
}: {
  name: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <p className="mt-4 text-6xl font-medium leading-none tracking-[-0.04em]">
        {name}
      </p>
      <p className="mt-4 text-lg text-white">{children}</p>
    </>
  );
}

function PlanDate({ plan, name }: { plan: NonNullable<Plan>; name: string }) {
  return (
    <p className="mt-1 text-pretty text-slate-300">
      {plan.status === "past_due"
        ? `The last payment failed. The card needs updating to keep ${name}.`
        : `${plan.cancelAtPeriodEnd ? "Ends" : "Renews"} on ${date(plan.periodEnd)}.`}
    </p>
  );
}

function UsageList({
  usage,
  workspace: { userId, teamId },
}: {
  usage: Awaited<ReturnType<typeof listUsage>>;
  workspace: Workspace;
}) {
  return (
    <>
      <h2 className={clsx(sectionTitleClass, "mt-14")}>Recent Usage</h2>
      {usage.length === 0 ? (
        <p className={clsx(cardClass, "mt-5 p-5 text-slate-300")}>
          No runs yet.
        </p>
      ) : (
        <ul
          className={clsx(cardClass, "mt-5 divide-y divide-slate-100/10 px-5")}
        >
          {usage.map((run) => (
            <li key={run.id} className="flex items-center gap-4 py-3">
              <span
                aria-hidden
                className="grid size-10 shrink-0 place-items-center rounded-full bg-[#161d5c] text-lg text-blue-100"
              >
                {run.action === "critique" ? (
                  <PiMagnifyingGlass />
                ) : (
                  <PiMagicWand />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-white">{actions[run.action]}</p>
                <p className="break-words text-sm text-slate-400">
                  {date(run.createdAt)} · {modelName(run.model)}
                  {teamId && ` · ${personName(run.user)}`}
                </p>
              </div>
              <p className="shrink-0 tabular-nums text-slate-200">
                {run.source !== "credits"
                  ? run.userId === userId
                    ? "Your key"
                    : "Own key"
                  : run.status === "refunded"
                    ? "Refunded"
                    : run.status === "held"
                      ? "Running"
                      : `−${run.credits}`}
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
