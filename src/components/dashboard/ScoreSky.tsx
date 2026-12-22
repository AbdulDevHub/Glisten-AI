"use client";

import { useState } from "react";
import clsx from "clsx";
import Link from "next/link";

import { dust, starPath } from "@/components/pricing/geometry";
import { describeChange, type ScoreHistory } from "@/lib/critic/scores";

const DUST = dust(90, 900, 420);
/** The scores where the critic's verdict changes (`scoreTone`). */
const LEVELS = [90, 70, 50];

/**
 * Each project is a constellation with one star per critique: older to newer
 * from left to right, and higher for a better score. Choosing another project
 * moves the stars into its shape.
 */
export default function ScoreSky({ projects }: { projects: ScoreHistory[] }) {
  const [chosen, setChosen] = useState(0);
  const project = projects[chosen] ?? projects[0];

  if (!project) {
    return (
      <Sky>
        <div className="max-w-sm lg:py-14">
          <h2 className="text-3xl font-medium tracking-[-0.03em] md:text-4xl">
            Your First Star
          </h2>
          <p className="mt-4 text-pretty text-slate-200">
            Every critique adds a star here. The better the score, the higher it
            sits, so you can watch a design improve.
          </p>
        </div>
        <svg
          aria-hidden
          viewBox="0 0 400 220"
          className="w-full max-w-md self-center"
        >
          <path
            d="M30 180 130 130 235 145 350 45"
            fill="none"
            strokeDasharray="2 9"
            strokeLinecap="round"
            strokeWidth="2.5"
            className="stroke-blue-100/50"
          />
          {["30 180", "130 130", "235 145"].map((place) => (
            <path
              key={place}
              d={starPath(13)}
              transform={`translate(${place})`}
              strokeWidth="1.5"
              className="fill-[#141b5c] stroke-blue-100/70"
            />
          ))}
          <path
            d={starPath(30)}
            transform="translate(350 45)"
            strokeWidth="2"
            className="fill-[#141b5c] stroke-[#ffd057]"
          />
        </svg>
      </Sky>
    );
  }

  const { scores } = project;
  const lowest = Math.min(
    ...projects.flatMap((each) => each.scores.map(({ score }) => score)),
  );
  const floor = Math.min(40, Math.floor(lowest / 10) * 10);
  const height = (score: number) => 10 + ((100 - score) / (100 - floor)) * 82;
  const places = scores.map((point, i) => ({
    ...point,
    x: scores.length === 1 ? 50 : 13 + (i / (scores.length - 1)) * 77,
    y: height(point.score),
  }));

  return (
    <Sky>
      <div className="min-w-0">
        <h2 className="text-3xl font-medium tracking-[-0.03em] md:text-4xl">
          Your Scores
        </h2>
        <ul className="-mx-3 mt-5 grid grid-cols-1 gap-1">
          {projects.map(({ id, name, scores: list }, i) => (
            <li key={id}>
              <button
                type="button"
                aria-pressed={id === project.id}
                onClick={() => setChosen(i)}
                className={clsx(
                  "flex min-h-14 w-full items-center gap-3 rounded-2xl px-3 py-2 text-left outline-none ring-yellow-300 transition-colors focus-visible:ring-2",
                  id === project.id ? "bg-white/10" : "hover:bg-white/5",
                )}
              >
                <span className="w-9 shrink-0 text-2xl font-medium tabular-nums">
                  {list[list.length - 1].score}
                </span>
                <span className="min-w-0">
                  <span className="block truncate">{name}</span>
                  <span className="block text-sm text-blue-100/80">
                    {describeChange(list)}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <Link
          href={`/app/projects/${project.id}`}
          className="mt-3 inline-flex min-h-11 items-center rounded font-medium text-yellow-200 outline-none ring-yellow-300 transition-colors hover:text-yellow-100 focus-visible:ring-2"
        >
          Open project
        </Link>
      </div>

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
          key={project.id}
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
        <ol aria-label={`Scores for ${project.name}, oldest first`}>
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
                    <span className="font-medium text-white">{score}</span>{" "}
                    {date}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    </Sky>
  );
}

function Sky({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative isolate overflow-hidden rounded-[2rem] bg-[linear-gradient(165deg,#0d1240,#1b2270_60%,#3a2f86)] p-6 md:p-9">
      <svg
        aria-hidden
        viewBox="0 0 900 420"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 -z-10 size-full fill-blue-100/25"
      >
        {DUST.map(({ x, y, size }) => (
          <path
            key={`${x},${y}`}
            d={starPath(size)}
            transform={`translate(${x} ${y})`}
          />
        ))}
      </svg>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,16rem)_minmax(0,1fr)] lg:gap-10">
        {children}
      </div>
    </div>
  );
}
