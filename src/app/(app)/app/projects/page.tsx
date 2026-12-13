import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";

import { buttonClass, cardClass } from "@/components/critic/styles";
import { projects as copy } from "@/content/app";
import { listProjects } from "@/lib/critic/queries";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = { title: copy.title };

export default async function ProjectsPage() {
  const { user } = await requireSession("/app/projects");
  const rows = await listProjects(user.id);

  return (
    <section>
      <h1 className="text-3xl font-medium md:text-4xl">{copy.title}</h1>
      <p className="mt-3 max-w-2xl text-slate-300">{copy.body}</p>

      {rows.length === 0 ? (
        <div className={clsx(cardClass, "mt-8 max-w-2xl p-5")}>
          <p className="text-slate-300">{copy.empty}</p>
          <Link href="/app/critic" className={clsx(buttonClass, "mt-4")}>
            Open the critic
          </Link>
        </div>
      ) : (
        <ul className="mt-8 grid max-w-3xl gap-3 sm:grid-cols-2">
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
                  {project.critiques === 1
                    ? "1 critique"
                    : `${project.critiques} critiques`}
                  {project.lastRunAt &&
                    ` · last ${new Date(project.lastRunAt).toLocaleDateString("en", { dateStyle: "medium" })}`}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
