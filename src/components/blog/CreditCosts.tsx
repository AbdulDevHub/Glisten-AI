import { starPath } from "@/components/pricing/geometry";
import { creditLabel, runCost } from "@/lib/billing/costs";

const RUNS = [
  { label: "Critique", credits: runCost("critique", false) },
  { label: "Chat tweak", credits: runCost("tweak", false) },
  { label: "Page or component", credits: runCost("generate", false) },
  { label: "Page, Max quality", credits: runCost("generate", true) },
];

/** What each kind of run costs, one star per credit. For blog posts. */
export default function CreditCosts() {
  return (
    <dl className="not-prose my-10 divide-y divide-slate-100/10 rounded-2xl border border-slate-100/15 bg-[#0c0e20] px-5 py-2 text-base sm:px-6">
      {RUNS.map(({ label, credits }) => (
        <div
          key={label}
          className="flex items-center justify-between gap-3 py-4"
        >
          <dt className="text-slate-300">{label}</dt>
          <dd className="flex shrink-0 items-center gap-2 font-medium sm:gap-3">
            <svg
              aria-hidden
              viewBox={`0 0 ${credits * 20} 20`}
              className="h-4 fill-[#ffd057]"
            >
              {Array.from({ length: credits }, (_, i) => (
                <path
                  key={i}
                  d={starPath(9)}
                  transform={`translate(${i * 20 + 10} 10)`}
                />
              ))}
            </svg>
            <span className="w-[4.25rem] whitespace-nowrap text-right">
              {creditLabel(credits)}
            </span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
