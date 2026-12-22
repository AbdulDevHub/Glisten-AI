import { Fragment } from "react";
import clsx from "clsx";
import Link from "next/link";

import { scoreFloor } from "@/components/dashboard/ScoreChart";
import ComponentSketch from "@/components/generator/ComponentSketch";
import { starPath } from "@/components/pricing/geometry";
import type { ScorePoint } from "@/lib/critic/scores";

/**
 * A project as a piece of sky: its scores as a constellation, or a sketched
 * component while it has none. The `large` one goes first in the list.
 */
export default function ProjectCard({
  id,
  name,
  details,
  scores,
  large = false,
}: {
  id: string;
  name: string;
  /** Counts and the last change. Lines break between them, not inside. */
  details: string[];
  scores: ScorePoint[];
  large?: boolean;
}) {
  const latest = scores.at(-1)?.score;
  return (
    <div
      className={clsx(
        "group relative flex h-full flex-col rounded-[2rem] p-5 transition-transform duration-200 hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0 md:p-6",
        large
          ? "gap-6 bg-[linear-gradient(165deg,#0d1240,#1b2270_60%,#3a2f86)] lg:flex-row-reverse lg:items-center lg:gap-10 lg:p-8"
          : "gap-5 bg-[linear-gradient(165deg,#0c1138,#161d5c)]",
      )}
    >
      <div className={clsx(large && "lg:w-3/5")}>
        {scores.length > 0 ? (
          <Constellation scores={scores} />
        ) : (
          <div className="grid aspect-[2/1] place-items-center">
            <ComponentSketch
              name="hero"
              className="w-3/5 text-blue-100 transition-colors group-hover:text-[#ffd057]"
            />
          </div>
        )}
      </div>
      <div
        className={clsx(
          "mt-auto flex min-w-0 items-end justify-between gap-4",
          large && "lg:my-auto lg:flex-1 lg:flex-col-reverse lg:items-start",
        )}
      >
        <div className="min-w-0 max-w-full">
          <h2
            className={clsx(
              "font-medium tracking-[-0.02em] transition-colors group-hover:text-[#ffd057]",
              large
                ? "line-clamp-3 break-words text-2xl md:text-3xl"
                : "line-clamp-2 break-words text-xl",
            )}
          >
            <Link
              href={`/app/projects/${id}`}
              className="outline-none after:absolute after:inset-0 after:rounded-[2rem] after:ring-yellow-300 after:ring-offset-4 after:ring-offset-[#070815] focus-visible:after:ring-2"
            >
              {name}
            </Link>
          </h2>
          <span className="mt-1 block text-pretty text-sm text-blue-100/80">
            {details.map((detail, i) => (
              <Fragment key={detail}>
                {i > 0 && " · "}
                <span className="whitespace-nowrap">{detail}</span>
              </Fragment>
            ))}
          </span>
        </div>
        {latest !== undefined && (
          <span
            role="img"
            aria-label={`Latest score ${latest} out of 100`}
            className={clsx(
              "shrink-0 font-medium tabular-nums leading-none tracking-[-0.04em]",
              large ? "text-6xl md:text-7xl" : "text-4xl",
            )}
          >
            {latest}
          </span>
        )}
      </div>
    </div>
  );
}

/** Scores from left to right, higher for a better one. The newest is gold. */
function Constellation({ scores }: { scores: ScorePoint[] }) {
  const floor = scoreFloor(scores);
  const places = scores.map(({ id, score }, i) => ({
    id,
    x: scores.length === 1 ? 100 : 16 + (i / (scores.length - 1)) * 166,
    y: Math.round(16 + ((100 - score) / (100 - floor)) * 70),
  }));
  return (
    <svg aria-hidden viewBox="0 0 200 100" className="w-full overflow-visible">
      <path
        d={`M${places.map(({ x, y }) => `${x} ${y}`).join("L")}`}
        className="fill-none stroke-blue-100/50 transition-colors group-hover:stroke-[#ffd057]"
      />
      {places.map(({ id, x, y }, i) => {
        const latest = i === places.length - 1;
        return (
          <path
            key={id}
            d={starPath(latest ? 13 : 6)}
            transform={`translate(${x} ${y})`}
            className={latest ? "fill-[#ffd057]" : "fill-blue-100"}
          />
        );
      })}
    </svg>
  );
}
