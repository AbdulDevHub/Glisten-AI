import Link from "next/link";
import clsx from "clsx";

import type { getPayment } from "@/lib/billing/credits";
import { creditLabel, runCost, type RunAction } from "@/lib/billing/costs";

/** What pays for this person's runs, and the balance when it's credits. */
export type Payment = NonNullable<Awaited<ReturnType<typeof getPayment>>>;

const linkClass = "text-blue-200 underline hover:text-yellow-300";

/** The line by a Run button that says what the run costs. */
export default function RunCost({
  payment: { source, balance, team, canBuy },
  action,
  maxQuality,
  className,
}: {
  payment: Payment;
  action: RunAction;
  maxQuality: boolean;
  className?: string;
}) {
  const cost = runCost(action, maxQuality);
  return (
    <p className={clsx("text-sm text-slate-400", className)}>
      {source !== "credits" ? (
        <>
          Runs on{" "}
          <Link href="/app/settings/keys" className={linkClass}>
            your {source === "openai" ? "OpenAI" : "Claude"} key
          </Link>
          .
        </>
      ) : balance >= cost ? (
        `Costs ${creditLabel(cost)}. ${balance} left${team ? " in the team" : ""}.`
      ) : (
        <>
          Costs {creditLabel(cost)}, and {team ? "the team has" : "you have"}{" "}
          {balance}.{" "}
          {canBuy ? (
            <>
              <Link href="/app/settings/billing" className={linkClass}>
                Get credits
              </Link>{" "}
              or{" "}
            </>
          ) : (
            team && "Ask the owner for more, or "
          )}
          <Link href="/app/settings/keys" className={linkClass}>
            {canBuy || team ? "use" : "Use"} your own key
          </Link>
          .
        </>
      )}
    </p>
  );
}

export function maxQualityHint({ source }: Payment) {
  if (source === "openai") {
    return "Uses GPT-6.3 Astra instead of GPT-6.2 Sol. Slower, and OpenAI charges more for it.";
  }
  return source === "anthropic"
    ? "Uses Claude Opus instead of Sonnet. Slower, and Anthropic charges more for it."
    : "Uses Claude Opus instead of Sonnet. Slower, and costs twice as much.";
}
