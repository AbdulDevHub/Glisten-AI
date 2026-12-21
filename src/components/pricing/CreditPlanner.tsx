"use client";

import { useState } from "react";
import clsx from "clsx";

import { plannerRuns } from "@/content/pricing";
import {
  creditLabel,
  monthOnPro,
  priceLabel,
  PRO,
  runCost,
  TOP_UP,
  type RunAction,
} from "@/lib/billing/costs";

import { starPath } from "./geometry";

const COLUMNS = 20;
const GAP = 14;
const STAR = starPath(5.5);
const MONTH = Array.from({ length: PRO.monthlyCredits }, (_, i) => i);

const startCounts = Object.fromEntries(
  plannerRuns.map(({ action, start }) => [action, start]),
) as Record<RunAction, number>;

function creditsFor(counts: Record<RunAction, number>, maxQuality: boolean) {
  return plannerRuns.reduce(
    (sum, { action }) => sum + counts[action] * runCost(action, maxQuality),
    0,
  );
}

/** The most the sliders can ask for, so the top-up row never changes size. */
const MOST_TOP_UPS = monthOnPro(
  creditsFor(
    Object.fromEntries(
      plannerRuns.map(({ action, max }) => [action, max]),
    ) as Record<RunAction, number>,
    true,
  ),
).topUps;

/** Sliders for a month of runs, and what that month would cost on Pro. */
export default function CreditPlanner() {
  const [counts, setCounts] = useState(startCounts);
  const [maxQuality, setMaxQuality] = useState(false);
  const credits = creditsFor(counts, maxQuality);
  const { topUps, left, priceCents } = monthOnPro(credits);

  return (
    <div className="mt-12 grid w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-100/15 bg-[#0c0e20] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="grid content-between gap-8 p-6 md:p-10">
        {plannerRuns.map(({ action, label, max }) => {
          const cost = runCost(action, maxQuality);
          return (
            <label key={action} className="block">
              <span className="flex items-baseline justify-between gap-4">
                <span className="text-lg font-medium">{label}</span>
                <span className="text-2xl font-medium tabular-nums">
                  {counts[action]}
                </span>
              </span>
              <span className="mt-1 flex items-center gap-2 text-sm text-slate-300">
                <Stars count={cost} />
                {creditLabel(cost)} each
              </span>
              <input
                type="range"
                aria-label={label}
                min={0}
                max={max}
                value={counts[action]}
                onChange={(event) =>
                  setCounts({ ...counts, [action]: Number(event.target.value) })
                }
                className="mt-1 block h-11 w-full cursor-pointer rounded-full accent-[#ffd057] outline-none ring-yellow-300 [color-scheme:dark] focus-visible:ring-2"
              />
            </label>
          );
        })}
        <label className="flex min-h-11 cursor-pointer items-center justify-between gap-6 border-t border-slate-100/10 pt-6">
          <span>
            <span className="block text-lg font-medium">Max Quality</span>
            <span className="mt-1 block text-sm text-slate-300">
              Runs on Claude Opus and doubles the credits.
            </span>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={maxQuality}
            onChange={(event) => setMaxQuality(event.target.checked)}
            className="peer sr-only"
          />
          <span
            aria-hidden
            className="flex h-8 w-14 shrink-0 rounded-full border border-slate-100/40 bg-[#070815] p-1 ring-yellow-300 ring-offset-2 ring-offset-[#0c0e20] transition-colors after:size-[1.375rem] after:rounded-full after:bg-slate-300 after:transition-transform peer-checked:border-transparent peer-checked:bg-[#ffd057] peer-checked:after:translate-x-6 peer-checked:after:bg-[#070815] peer-focus-visible:ring-2 motion-reduce:after:transition-none"
          />
        </label>
      </div>

      <div className="flex flex-col border-t border-slate-100/10 bg-[radial-gradient(34rem_26rem_at_60%_30%,rgba(59,130,246,0.26),transparent)] p-6 md:p-10 lg:border-l lg:border-t-0">
        <p className="flex items-baseline gap-3">
          <span className="text-6xl font-medium tabular-nums tracking-tight">
            {credits}
          </span>
          <span className="text-lg text-slate-300">
            {credits === 1 ? "credit" : "credits"} a month
          </span>
        </p>

        <svg
          aria-hidden
          viewBox={`0 0 ${COLUMNS * GAP} ${(MONTH.length / COLUMNS) * GAP}`}
          className="mt-8 w-full"
        >
          {MONTH.map((i) => (
            <path
              key={i}
              d={STAR}
              transform={`translate(${((i % COLUMNS) + 0.5) * GAP} ${(Math.floor(i / COLUMNS) + 0.5) * GAP})`}
              className={clsx(
                "transition-[fill] duration-300 motion-reduce:transition-none",
                i < credits ? "fill-[#ffd057]" : "fill-slate-100/15",
              )}
            />
          ))}
        </svg>
        <div aria-hidden className="mt-5 flex items-center gap-2">
          <span className="mr-1 text-sm text-slate-300">Top-Ups</span>
          {Array.from({ length: MOST_TOP_UPS }, (_, i) => (
            <span
              key={i}
              className={clsx(
                "grow rounded-full border py-1 text-center text-xs tabular-nums transition-colors",
                i < topUps
                  ? "border-blue-200 bg-blue-200 font-medium text-[#070815]"
                  : "border-slate-100/15 text-slate-400",
              )}
            >
              +{TOP_UP.credits}
            </span>
          ))}
        </div>

        <p
          aria-live="polite"
          className="mt-auto min-h-[5.5rem] text-pretty pt-8 text-xl"
        >
          {topUps === 0 ? (
            <>
              <strong className="font-medium text-yellow-200">
                Pro covers it for {priceLabel({ priceCents })}
              </strong>
              , with {creditLabel(left)} to spare.
            </>
          ) : (
            <>
              <strong className="font-medium text-yellow-200">
                Pro and {topUps === 1 ? "a top-up" : `${topUps} top-ups`} for{" "}
                {priceLabel({ priceCents })}
              </strong>
              , with {creditLabel(left)} kept for later.
            </>
          )}
        </p>
      </div>
    </div>
  );
}

function Stars({ count }: { count: number }) {
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${count * 16} 16`}
      className="h-4 fill-[#ffd057]"
    >
      {Array.from({ length: count }, (_, i) => (
        <path
          key={i}
          d={starPath(7)}
          transform={`translate(${i * 16 + 8} 8)`}
        />
      ))}
    </svg>
  );
}
