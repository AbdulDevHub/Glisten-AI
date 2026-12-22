"use client";

import { useState } from "react";
import clsx from "clsx";
import Link from "next/link";

import SkyPanel from "@/components/app/SkyPanel";
import FirstStar from "@/components/dashboard/FirstStar";
import ScoreChart, { scoreFloor } from "@/components/dashboard/ScoreChart";
import { describeChange, type ScoreHistory } from "@/lib/critic/scores";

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
        <FirstStar />
      </Sky>
    );
  }

  const all = projects.flatMap((each) => each.scores);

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

      <ScoreChart
        name={project.name}
        scores={project.scores}
        floor={scoreFloor(all)}
      />
    </Sky>
  );
}

function Sky({ children }: { children: React.ReactNode }) {
  return (
    <SkyPanel className="p-6 md:p-9">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,16rem)_minmax(0,1fr)] lg:gap-10">
        {children}
      </div>
    </SkyPanel>
  );
}
