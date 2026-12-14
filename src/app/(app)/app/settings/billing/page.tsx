import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";

import BillingButton from "@/components/billing/BillingButton";
import PurchaseStatus from "@/components/billing/PurchaseStatus";
import { cardClass } from "@/components/critic/styles";
import Notice from "@/components/Notice";
import { settings } from "@/content/app";
import { canUseAi } from "@/lib/ai/access";
import { modelName } from "@/lib/ai/models";
import { priceLabel, PRO, TOP_UP } from "@/lib/billing/costs";
import { getBalance, listUsage } from "@/lib/billing/credits";
import { stripeIsLive } from "@/lib/billing/mode";
import { getSubscription, purchaseArrived } from "@/lib/billing/stripe";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = { title: "Billing" };

const date = (value: Date) =>
  value.toLocaleDateString("en", { dateStyle: "medium" });

const actions = {
  critique: "Critique",
  generate: "Generation",
  tweak: "Tweak",
};

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ session?: string }>;
}) {
  const { user } = await requireSession("/app/settings/billing");
  if (!canUseAi(user.email)) return <Notice>{settings.closed}</Notice>;

  const { session } = await searchParams;
  const balance = await getBalance(user.id);
  const [subscription, usage, arrived] = await Promise.all([
    getSubscription(user.id),
    listUsage(user.id),
    session ? purchaseArrived(user.id, session) : false,
  ]);

  return (
    <>
      {session && <PurchaseStatus arrived={arrived} />}
      {!stripeIsLive() && (
        <p className="mb-6 rounded-lg border border-yellow-200/30 bg-yellow-100/5 px-4 py-3 text-sm text-yellow-100">
          {settings.testMode}
        </p>
      )}

      <div className={clsx(cardClass, "p-5")}>
        <h2 className="text-xl font-medium">Plan</h2>
        {subscription ? (
          <>
            <p className="mt-2 text-white">Pro, {priceLabel(PRO)} per month</p>
            <p className="mt-1 text-sm text-slate-400">
              {subscription.status === "past_due"
                ? "The last payment failed. Update your card to keep Pro."
                : `${subscription.cancelAtPeriodEnd ? "Ends" : "Renews"} on ${date(subscription.periodEnd)}.`}
            </p>
            <div className="mt-4">
              <BillingButton>Manage billing</BillingButton>
            </div>
          </>
        ) : (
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
            <div className="mt-4">
              <BillingButton purchase="pro">Subscribe to Pro</BillingButton>
            </div>
          </>
        )}
      </div>

      <div className={clsx(cardClass, "mt-6 p-5")}>
        <h2 className="text-xl font-medium">Credits</h2>
        <p className="mt-2 text-4xl font-medium tabular-nums text-white">
          {balance.total}
        </p>
        <p className="mt-1 text-sm text-slate-400">
          {balance.monthly} monthly, {balance.topUp} from top-ups. Monthly
          credits are used first.
        </p>
        {subscription && (
          <div className="mt-4">
            <BillingButton purchase="topup">
              Buy {TOP_UP.credits} credits for {priceLabel(TOP_UP)}
            </BillingButton>
          </div>
        )}
      </div>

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
              <div>
                <p className="text-white">{actions[run.action]}</p>
                <p className="text-sm text-slate-400">
                  {date(run.createdAt)} · {modelName(run.model)}
                </p>
              </div>
              <p className="shrink-0 text-sm tabular-nums text-slate-300">
                {run.source !== "credits"
                  ? "Your key"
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
