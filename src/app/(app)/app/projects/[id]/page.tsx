import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import clsx from "clsx";

import CritiqueList from "@/components/critic/CritiqueList";
import { buttonClass, scoreTone } from "@/components/critic/styles";
import { getProject } from "@/lib/critic/queries";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = { title: "Project" };

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user } = await requireSession(`/app/projects/${id}`);
  const project = await getProject(id, user.id);
  if (!project) notFound();

  const scored = project.critiques.filter(
    (c) => c.status === "done" && c.score !== null,
  );
  const latest = scored[0]?.score ?? null;
  const first = scored.at(-1)?.score ?? null;
  const change =
    latest !== null && first !== null && scored.length > 1
      ? latest - first
      : null;

  return (
    <section>
      <p className="text-sm text-slate-400">
        <Link
          href="/app/projects"
          className="text-blue-200 underline hover:text-yellow-300"
        >
          Projects
        </Link>
      </p>
      <h1 className="mt-2 break-words text-3xl font-medium md:text-4xl">
        {project.name}
      </h1>
      {latest !== null && (
        <p className="mt-3 text-slate-300">
          Latest score{" "}
          <span className={clsx("font-medium tabular-nums", scoreTone(latest))}>
            {latest}
          </span>
          {change !== null && (
            <span className="text-slate-400">
              {" "}
              ({change >= 0 ? "+" : ""}
              {change} since the first version)
            </span>
          )}
        </p>
      )}

      <Link
        href={`/app/critic?project=${project.id}`}
        className={clsx(buttonClass, "mt-6")}
      >
        Critique a new version
      </Link>

      <div className="mt-10 max-w-3xl">
        <h2 className="text-xl font-medium">Version history</h2>
        <div className="mt-4">
          {project.critiques.length > 0 ? (
            <CritiqueList
              items={project.critiques}
              showProject={false}
              numbered
            />
          ) : (
            <p className="text-slate-400">No critiques in this project yet.</p>
          )}
        </div>
      </div>
    </section>
  );
}
