"use client";

import { useState } from "react";
import clsx from "clsx";

import { buttonLinkClass } from "@/components/ButtonLink";
import { starPath } from "@/components/pricing/geometry";

/** `from` is the version it was built on; `lane` is the row it's drawn in. */
type Version = { from: number | null; lane: number };

/** Version 4 went back to version 2, so it starts a second row. */
const START: Version[] = [
  { from: null, lane: 0 },
  { from: 0, lane: 0 },
  { from: 1, lane: 0 },
  { from: 1, lane: 1 },
];
const MOST = 6;
/** Enough for every new version to start its own row. */
const LANES = 2 + MOST - START.length;

const left = (index: number) => ((index + 0.5) / MOST) * 100;
const top = (lane: number) => ((lane + 0.5) / LANES) * 100;

/** A made-up project's versions, to show that any of them can be built on. */
export default function VersionDemo() {
  const [versions, setVersions] = useState(START);
  const [selected, setSelected] = useState(START.length - 1);
  const full = versions.length === MOST;

  const history = new Set<number>();
  for (let i: number | null = selected; i !== null; i = versions[i].from) {
    history.add(i);
  }

  function addVersion() {
    if (full) {
      setVersions(START);
      setSelected(START.length - 1);
      return;
    }
    // The first change continues the row; a second one from there branches off.
    const branches = versions.some(({ from }) => from === selected);
    const lane = branches
      ? Math.max(...versions.map((version) => version.lane)) + 1
      : versions[selected].lane;
    setVersions([...versions, { from: selected, lane }]);
    setSelected(versions.length);
  }

  const { from } = versions[selected];

  return (
    <figure className="not-prose my-10 overflow-hidden rounded-2xl border border-slate-100/15 bg-[#0c0e20] text-base">
      <div className="bg-[radial-gradient(70%_90%_at_50%_30%,rgba(59,130,246,0.25),transparent)] px-3 py-5 sm:px-6">
        <div
          role="group"
          aria-label="Versions"
          className="relative h-56 tabular-nums"
        >
          <svg
            aria-hidden
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 size-full"
          >
            {versions.map(
              ({ from, lane }, i) =>
                from !== null && (
                  <line
                    key={i}
                    x1={left(from)}
                    y1={top(versions[from].lane)}
                    x2={left(i)}
                    y2={top(lane)}
                    vectorEffect="non-scaling-stroke"
                    strokeWidth="1.5"
                    className={clsx(
                      "transition-colors motion-reduce:transition-none",
                      history.has(i)
                        ? "stroke-[#ffd057]"
                        : "stroke-blue-200/25",
                    )}
                  />
                ),
            )}
          </svg>
          {versions.map(({ lane }, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Version ${i + 1}`}
              aria-pressed={i === selected}
              onClick={() => setSelected(i)}
              style={{ left: `${left(i)}%`, top: `${top(lane)}%` }}
              className="group absolute grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full outline-none ring-yellow-300 focus-visible:ring-2"
            >
              <svg
                aria-hidden
                viewBox="-16 -16 32 32"
                className={clsx(
                  "transition duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:rotate-90 motion-reduce:transition-none",
                  i === selected ? "size-9" : "size-6",
                  history.has(i) ? "fill-[#ffd057]" : "fill-blue-200",
                )}
              >
                <path d={starPath(16)} />
              </svg>
              <span
                className={clsx(
                  "absolute bottom-full -mb-1.5 text-sm",
                  i === selected ? "text-white" : "text-slate-300",
                )}
              >
                {i + 1}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100/10 p-6 sm:px-8">
        <p aria-live="polite" className="text-slate-300">
          <strong className="font-medium text-white">
            Version {selected + 1}
          </strong>
          {from === null ? ", the first one" : `, built on version ${from + 1}`}
        </p>
        <button
          type="button"
          onClick={addVersion}
          className={clsx(buttonLinkClass, "min-h-11 items-center")}
        >
          {full ? "Start over" : "Ask for a change"}
        </button>
      </div>
      <figcaption className="border-t border-slate-100/10 px-6 py-3 text-sm text-slate-400 sm:px-8">
        A made-up project. Pick an older star, then ask for a change.
      </figcaption>
    </figure>
  );
}
