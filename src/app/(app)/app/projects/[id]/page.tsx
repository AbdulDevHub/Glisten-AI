import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import clsx from "clsx";

import DeleteWork from "@/components/app/DeleteWork";
import CritiqueList from "@/components/critic/CritiqueList";
import { buttonClass, scoreTone } from "@/components/critic/styles";
import GenerationList from "@/components/generator/GenerationList";
import MoveToTeam from "@/components/team/MoveToTeam";
import OpenItemWorkspace from "@/components/team/OpenItemWorkspace";
import { canUseTools } from "@/lib/ai/access";
import { getProject } from "@/lib/critic/queries";
import { listProjectGenerations } from "@/lib/generator/queries";
import { requireSession } from "@/lib/session";
import { canDelete, findWorkspace, listTeams } from "@/lib/workspaces";

export const metadata: Metadata = { title: "Project" };

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user } = await requireSession(`/app/projects/${id}`);
  const [project, generations] = await Promise.all([
    getProject(id, user.id),
    listProjectGenerations(id, user.id),
  ]);
  const workspace =
    project && (await findWorkspace(user.id, project.organizationId));
  if (!project || !workspace) notFound();
  const inTeam = project.organizationId !== null;
  const teams =
    inTeam || !canUseTools(user.email) ? [] : await listTeams(user.id);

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
      <OpenItemWorkspace teamId={project.organizationId} />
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

      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          href={`/app/critic?project=${project.id}`}
          className={buttonClass}
        >
          Critique a new version
        </Link>
        <Link
          href={`/app/generator?project=${project.id}`}
          className={buttonClass}
        >
          Generate a component
        </Link>
      </div>

      <div className="mt-10 max-w-3xl">
        <h2 className="text-xl font-medium">Critiques</h2>
        <div className="mt-4">
          {project.critiques.length > 0 ? (
            <CritiqueList
              items={project.critiques}
              showProject={false}
              showAuthor={inTeam}
              numbered
            />
          ) : (
            <p className="text-slate-400">No critiques in this project yet.</p>
          )}
        </div>
      </div>

      <div className="mt-10 max-w-3xl">
        <h2 className="text-xl font-medium">Generations</h2>
        <div className="mt-4">
          {generations.length > 0 ? (
            <GenerationList
              items={generations}
              showProject={false}
              showAuthor={inTeam}
            />
          ) : (
            <p className="text-slate-400">
              No generated components in this project yet.
            </p>
          )}
        </div>
      </div>

      {teams.length > 0 && <MoveToTeam projectId={project.id} teams={teams} />}
      {canDelete(workspace, project.userId) && (
        <DeleteWork kind="project" id={project.id} next="/app/projects" />
      )}
    </section>
  );
}
