import clsx from "clsx";

import { starPath } from "@/components/pricing/geometry";
import type { UseCase } from "@/content/use-cases";
import { creditLabel, runCost } from "@/lib/billing/costs";

/** What one time through a workflow costs. */
export function roundCredits(runs: UseCase["runs"]) {
  return runs.reduce((sum, run) => sum + runCost(run, false), 0);
}

/** The same, with one star per credit. */
export default function RoundCost({
  runs,
  className,
}: {
  runs: UseCase["runs"];
  className?: string;
}) {
  const credits = roundCredits(runs);
  return (
    <p className={clsx("flex items-center gap-3", className)}>
      <svg
        aria-hidden
        viewBox={`0 0 ${credits * 20} 20`}
        className="h-5 fill-[#ffd057]"
      >
        {Array.from({ length: credits }, (_, i) => (
          <path
            key={i}
            d={starPath(9)}
            transform={`translate(${i * 20 + 10} 10)`}
          />
        ))}
      </svg>
      {creditLabel(credits)} a round
    </p>
  );
}
