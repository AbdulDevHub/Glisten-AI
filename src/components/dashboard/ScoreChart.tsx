import clsx from "clsx";
import Link from "next/link";

import { starPath } from "@/components/pricing/geometry";
import type { ScorePoint } from "@/lib/critic/scores";

/** The scores where the critic's verdict changes (`scoreTone`). */
const LEVELS = [90, 70, 50];

/** The bottom of the chart: 40, or lower when a score needs it. */
export function scoreFloor(scores: { score: number }[]) {
  const lowest = Math.min(40, ...scores.map(({ score }) => score));
  return Math.floor(lowest / 10) * 10;
}

/**
 * A project's scores as a constellation: older to newer from left to right,
 * and higher for a better score. Each star opens its critique.
 */
export default function ScoreChart({
  name,
  scores,
  floor,
}: {
  name: string;
  scores: ScorePoint[];
  floor: number;
}) {
  const height = (score: number) => 10 + ((100 - score) / (100 - floor)) * 82;
  const places = scores.map((point, i) => ({
    ...point,
    x: scores.length === 1 ? 50 : 13 + (i / (scores.length - 1)) * 77,
    y: height(point.score),
  }));

  return (
    <div className="relative h-64 lg:h-auto lg:min-h-[20rem]">
      {LEVELS.map((level) => (
        <div
          key={level}
          aria-hidden
          style={{ top: `${height(level)}%` }}
          className="absolute inset-x-0 flex items-center gap-3 text-xs tabular-nums text-blue-100/80"
        >
          <span className="w-4">{level}</span>
          <span className="h-px flex-1 bg-blue-100/15" />
        </div>
      ))}
      <svg
        key={scores.map(({ id }) => id).join()}
        aria-hidden
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="score-line absolute inset-0 size-full"
      >
        <path
          d={`M${places.map(({ x, y }) => `${x} ${y}`).join("L")}`}
          fill="none"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
          className="stroke-blue-100/60"
        />
      </svg>
      <ol aria-label={`Scores for ${name}, oldest first`}>
        {places.map(({ id, score, date, x, y }, i) => {
          const latest = i === places.length - 1;
          return (
            <li
              // Counted from the newest, so the gold star stays the newest.
              key={places.length - i}
              style={{ transform: `translate(${x}%, ${y}%)` }}
              className="pointer-events-none absolute inset-0 transition-transform duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
            >
              <Link
                href={`/app/critic/${id}`}
                aria-label={`Score ${score} out of 100, ${date}`}
                className="group pointer-events-auto absolute grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full outline-none ring-yellow-300 focus-visible:ring-2"
              >
                <svg
                  aria-hidden
                  viewBox="-22 -22 44 44"
                  className={clsx(
                    "size-11 overflow-visible transition-transform duration-200 group-hover:scale-125 motion-reduce:transition-none",
                    latest && "drop-shadow-[0_0_16px_rgba(255,208,87,0.9)]",
                  )}
                >
                  <path
                    d={starPath(latest ? 22 : 11)}
                    className={latest ? "fill-[#ffd057]" : "fill-blue-100"}
                  />
                </svg>
                <span
                  className={clsx(
                    "pointer-events-none absolute z-10 whitespace-nowrap rounded-lg bg-[#070815] px-3 py-1.5 text-sm text-slate-200 opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100",
                    y < 30 ? "top-full mt-1" : "bottom-full mb-1",
                    x < 30 ? "left-0" : x > 70 && "right-0",
                  )}
                >
                  <span className="font-medium text-white">{score}</span> {date}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
