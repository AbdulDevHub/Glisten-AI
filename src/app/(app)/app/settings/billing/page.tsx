import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";

import BillingButton from "@/components/billing/BillingButton";
import PurchaseStatus from "@/components/billing/PurchaseStatus";
import { ChangeSeats, ChooseSeats } from "@/components/billing/Seats";
import { cardClass } from "@/components/critic/styles";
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

  return (
    <>
      {session && <PurchaseStatus arrived={arrived} />}
      {isOwner && !stripeIsLive() && (
        <p className="mb-6 rounded-lg border border-yellow-200/30 bg-yellow-100/5 px-4 py-3 text-sm text-yellow-100">
          {settings.testMode}
        </p>
      )}

      <div className={clsx(cardClass, "p-5")}>
        <h2 className="text-xl font-medium">Plan</h2>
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
          <div className="mt-6 border-t border-slate-100/10 pt-5">
            <p className="mb-3 text-sm text-slate-400">
              Your last plan has ended. Its invoices are still on Stripe.
            </p>
            <BillingButton teamId={teamId}>View past invoices</BillingButton>
          </div>
        )}
      </div>

      <div className={clsx(cardClass, "mt-6 p-5")}>
        <h2 className="text-xl font-medium">
          {teamId ? "Shared Credits" : "Credits"}
        </h2>
        <p className="mt-2 text-4xl font-medium tabular-nums text-white">
          {balance.total}
        </p>
        <p className="mt-1 text-sm text-slate-400">
          {balance.monthly} monthly, {balance.topUp} from top-ups. Monthly
          credits are used first.
        </p>
        {plan && canBuy && (
          <div className="mt-4">
            <BillingButton teamId={teamId} purchase="topup">
              Buy {TOP_UP.credits} credits for {priceLabel(TOP_UP)}
            </BillingButton>
          </div>
        )}
      </div>

      <UsageList usage={usage} workspace={workspace} />
    </>
  );
}

function ProPlan({ plan, canBuy }: { plan: Plan; canBuy: boolean }) {
  if (!plan) {
    return (
      <>
        <p className="mt-2 text-slate-300">
          You&apos;re not subscribed. Pro is {priceLabel(PRO)} per month and
          includes {PRO.monthlyCredits} credits every month. Or{" "}
          <Link
            href="/app/settings/keys"
            className="text-blue-200 underline hover:text-yellow-300"
          >
            use your own API key
          </Link>{" "}
          for free.
        </p>
        {canBuy ? (
          <div className="mt-4">
            <BillingButton teamId={null} purchase="plan">
              Subscribe to Pro
            </BillingButton>
          </div>
        ) : (
          <p className="mt-3 text-sm text-slate-400">
            Plans aren&apos;t on sale yet, so you can&apos;t subscribe for now.
          </p>
        )}
      </>
    );
  }
  return (
    <>
      <p className="mt-2 text-white">Pro, {priceLabel(PRO)} per month</p>
      <PlanDate plan={plan} name="Pro" />
      <div className="mt-4">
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
        <p className="mt-2 text-slate-300">{teamCopy.readOnly}</p>
        {canBuy ? (
          <>
            <p className="mt-3 text-slate-300">
              Team is {priceLabel(TEAM)} per seat each month. Every seat adds{" "}
              {TEAM.monthlyCredits} credits a month to a pool everyone shares.
            </p>
            <ChooseSeats teamId={teamId} used={used} />
          </>
        ) : (
          <p className="mt-3 text-sm text-slate-400">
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
      <p className="mt-2 text-white">
        Team, {seatLabel(plan.seats)} at {priceLabel(TEAM)} per month each
      </p>
      <p className="mt-1 text-sm text-slate-400">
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
        <p className="mt-3 text-sm text-slate-400">
          Only the team&apos;s owner can change seats and billing.
        </p>
      )}
    </>
  );
}

function PlanDate({ plan, name }: { plan: NonNullable<Plan>; name: string }) {
  return (
    <p className="mt-1 text-sm text-slate-400">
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
      <h2 className="mt-10 text-xl font-medium">Recent Usage</h2>
      {usage.length === 0 ? (
        <p className="mt-2 text-sm text-slate-400">No runs yet.</p>
      ) : (
        <ul
          className={clsx(cardClass, "mt-4 divide-y divide-slate-100/10 px-5")}
        >
          {usage.map((run) => (
            <li
              key={run.id}
              className="flex items-baseline justify-between gap-4 py-3"
            >
              <div className="min-w-0">
                <p className="text-white">{actions[run.action]}</p>
                <p className="break-words text-sm text-slate-400">
                  {date(run.createdAt)} · {modelName(run.model)}
                  {teamId && ` · ${personName(run.user)}`}
                </p>
              </div>
              <p className="shrink-0 text-sm tabular-nums text-slate-300">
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
