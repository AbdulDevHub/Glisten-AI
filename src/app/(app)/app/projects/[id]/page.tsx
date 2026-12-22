import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import clsx from "clsx";

import DeleteWork from "@/components/app/DeleteWork";
import CritiqueList from "@/components/critic/CritiqueList";
import SkyPanel from "@/components/app/SkyPanel";
import {
  appTitleClass,
  buttonClass,
  cardClass,
  primaryButtonClass,
} from "@/components/critic/styles";
import FirstStar from "@/components/dashboard/FirstStar";
import ScoreChart, { scoreFloor } from "@/components/dashboard/ScoreChart";
import GenerationList from "@/components/generator/GenerationList";
import MoveToTeam from "@/components/team/MoveToTeam";
import OpenItemWorkspace from "@/components/team/OpenItemWorkspace";
import { textLinkClass } from "@/components/textLink";
import { canUseTools } from "@/lib/ai/access";
import { getProject } from "@/lib/critic/queries";
import { groupScores } from "@/lib/critic/scores";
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

  const [history] = groupScores(
    scored.map(({ id, score, createdAt }) => ({
      id,
      score,
      date: createdAt.toLocaleDateString("en", { dateStyle: "medium" }),
      project,
    })),
  );

  return (
    <section>
      <OpenItemWorkspace teamId={project.organizationId} />
      <p>
        <Link href="/app/projects" className={textLinkClass}>
          Projects
        </Link>
      </p>
      <h1 className={clsx(appTitleClass, "mt-4")}>{project.name}</h1>

      <SkyPanel className="mt-8 p-6 md:mt-10 md:p-9">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] lg:gap-10">
          <div className="flex min-w-0 flex-col">
            {latest !== null ? (
              <>
                <h2 className="text-2xl font-medium tracking-[-0.02em]">
                  Latest Score
                </h2>
                <p className="mt-3 text-8xl font-medium tabular-nums leading-none tracking-[-0.05em]">
                  {latest}
                </p>
                {change !== null && (
                  <p className="mt-3 text-pretty text-lg text-blue-50">
                    {change === 0
                      ? "The same as"
                      : `${change > 0 ? "Up" : "Down"} ${Math.abs(change)} since`}{" "}
                    the first version
                  </p>
                )}
              </>
            ) : (
              <>
                <h2 className="text-3xl font-medium tracking-[-0.03em]">
                  No Scores Yet
                </h2>
                <p className="mt-4 text-pretty text-slate-200">
                  Every critique adds a star here. The better the score, the
                  higher it sits.
                </p>
              </>
            )}
            <div className="mt-8 flex flex-wrap gap-3 lg:mt-auto lg:flex-col lg:items-start lg:pt-8">
              <Link
                href={`/app/critic?project=${project.id}`}
                className={primaryButtonClass}
              >
                {latest !== null ? "Critique a new version" : "Run a critique"}
              </Link>
              <Link
                href={`/app/generator?project=${project.id}`}
                className={clsx(buttonClass, "min-h-12")}
              >
                Generate a component
              </Link>
            </div>
          </div>
          {history ? (
            <div className="flex min-w-0 flex-col gap-3">
              <div className="flex-1 lg:grid">
                <ScoreChart
                  name={project.name}
                  scores={history.scores}
                  floor={scoreFloor(history.scores)}
                />
              </div>
              {scored.length > history.scores.length && (
                <p className="text-right text-sm text-blue-100/80">
                  The latest {history.scores.length} of {scored.length} scores
                </p>
              )}
            </div>
          ) : (
            <FirstStar />
          )}
        </div>
      </SkyPanel>

      <div className="mt-14 grid items-start gap-x-8 gap-y-12 lg:grid-cols-2">
        <div className="min-w-0">
          <h2 className="text-2xl font-medium tracking-[-0.02em]">Critiques</h2>
          <div className="mt-5">
            {project.critiques.length > 0 ? (
              <CritiqueList
                items={project.critiques}
                showProject={false}
                showAuthor={inTeam}
                numbered
              />
            ) : (
              <p className={clsx(cardClass, "p-5 text-slate-300")}>
                No critiques in this project yet.
              </p>
            )}
          </div>
        </div>
        <div className="min-w-0">
          <h2 className="text-2xl font-medium tracking-[-0.02em]">
            Generations
          </h2>
          <div className="mt-5">
            {generations.length > 0 ? (
              <GenerationList
                items={generations}
                showProject={false}
                showAuthor={inTeam}
              />
            ) : (
              <p className={clsx(cardClass, "p-5 text-slate-300")}>
                No generated components in this project yet.
              </p>
            )}
          </div>
        </div>
      </div>

      {teams.length > 0 && <MoveToTeam projectId={project.id} teams={teams} />}
      {canDelete(workspace, project.userId) && (
        <DeleteWork kind="project" id={project.id} next="/app/projects" />
      )}
    </section>
  );
}
