import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";

import { buttonClass, cardClass } from "@/components/critic/styles";
import { projects as copy } from "@/content/app";
import { listProjects } from "@/lib/critic/queries";
import { requireSession } from "@/lib/session";
import { getWorkspace } from "@/lib/workspaces";

export const metadata: Metadata = { title: copy.title };

function countLabel(count: number, noun: string) {
  if (count === 0) return "";
  return count === 1 ? `1 ${noun}` : `${count} ${noun}s`;
}

export default async function ProjectsPage() {
  await requireSession("/app/projects");
  const rows = await listProjects(await getWorkspace());

  return (
    <section>
      <h1 className="text-3xl font-medium md:text-4xl">{copy.title}</h1>
      <p className="mt-3 max-w-2xl text-slate-300">{copy.body}</p>

      {rows.length === 0 ? (
        <div className={clsx(cardClass, "mt-8 max-w-2xl p-5")}>
          <p className="text-slate-300">{copy.empty}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/app/critic" className={buttonClass}>
              Open the critic
            </Link>
            <Link href="/app/generator" className={buttonClass}>
              Open the generator
            </Link>
          </div>
        </div>
      ) : (
        <ul className="mt-8 grid max-w-3xl grid-cols-1 gap-3 sm:grid-cols-2">
          {rows.map((project) => (
            <li key={project.id}>
              <Link
                href={`/app/projects/${project.id}`}
                className={clsx(
                  cardClass,
                  "block h-full p-5 outline-none ring-yellow-300 transition-colors hover:border-yellow-200/40 focus-visible:ring-2",
                )}
              >
                <h2 className="truncate text-lg font-medium text-white">
                  {project.name}
                </h2>
                <p className="mt-2 text-sm text-slate-400">
                  {[
                    countLabel(project.critiques, "critique"),
                    countLabel(project.generations, "generation"),
                    project.updatedAt.toLocaleDateString("en", {
                      dateStyle: "medium",
                    }),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
