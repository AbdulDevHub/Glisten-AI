import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";

import SkyPanel from "@/components/app/SkyPanel";
import {
  appTitleClass,
  buttonClass,
  primaryButtonClass,
} from "@/components/critic/styles";
import FirstStar from "@/components/dashboard/FirstStar";
import ProjectCard from "@/components/projects/ProjectCard";
import { projects as copy } from "@/content/app";
import { listProjects, listScoreHistory } from "@/lib/critic/queries";
import { requireSession } from "@/lib/session";
import { getWorkspace } from "@/lib/workspaces";

export const metadata: Metadata = { title: copy.title };

function countLabel(count: number, noun: string) {
  if (count === 0) return "";
  return count === 1 ? `1 ${noun}` : `${count} ${noun}s`;
}

export default async function ProjectsPage() {
  await requireSession("/app/projects");
  const workspace = await getWorkspace();
  const [rows, histories] = await Promise.all([
    listProjects(workspace),
    listScoreHistory(workspace, Infinity),
  ]);
  const scores = new Map(histories.map((each) => [each.id, each.scores]));

  return (
    <section>
      <h1 className={appTitleClass}>{copy.title}</h1>
      <p className="mt-4 max-w-2xl text-pretty text-lg text-slate-300">
        {copy.body}
      </p>

      {rows.length === 0 ? (
        <SkyPanel className="mt-8 p-6 md:mt-10 md:p-9">
          <div className="grid items-center gap-8 lg:grid-cols-2">
            <div className="max-w-sm">
              <h2 className="text-3xl font-medium tracking-[-0.03em]">
                Start Your First Project
              </h2>
              <p className="mt-4 text-pretty text-slate-200">{copy.empty}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/app/critic" className={primaryButtonClass}>
                  Open the critic
                </Link>
                <Link
                  href="/app/generator"
                  className={clsx(buttonClass, "min-h-12")}
                >
                  Open the generator
                </Link>
              </div>
            </div>
            <FirstStar />
          </div>
        </SkyPanel>
      ) : (
        <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 md:mt-10">
          {rows.map((project, i) => (
            <li key={project.id} className={clsx(i === 0 && "sm:col-span-2")}>
              <ProjectCard
                id={project.id}
                name={project.name}
                large={i === 0}
                scores={scores.get(project.id) ?? []}
                details={[
                  countLabel(project.critiques, "critique"),
                  countLabel(project.generations, "generation"),
                  project.updatedAt.toLocaleDateString("en", {
                    dateStyle: "medium",
                  }),
                ].filter(Boolean)}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
