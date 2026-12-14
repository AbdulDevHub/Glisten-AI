import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import clsx from "clsx";

import DeleteWork from "@/components/app/DeleteWork";
import CritiqueViewer from "@/components/critic/CritiqueViewer";
import { buttonClass, cardClass, scoreTone } from "@/components/critic/styles";
import OpenItemWorkspace from "@/components/team/OpenItemWorkspace";
import { modelName } from "@/lib/ai/models";
import { getCritique } from "@/lib/critic/queries";
import { requireSession } from "@/lib/session";
import { canDelete, findWorkspace, personName } from "@/lib/workspaces";

export const metadata: Metadata = { title: "Critique" };

export default async function CritiquePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user } = await requireSession(`/app/critic/${id}`);
  const critique = await getCritique(id, user.id);
  const workspace =
    critique && (await findWorkspace(user.id, critique.project.organizationId));
  if (!critique || !workspace) notFound();

  const date = critique.createdAt.toLocaleString("en", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  const again = `/app/critic?project=${critique.project.id}`;

  return (
    <section>
      <OpenItemWorkspace teamId={critique.project.organizationId} />
      <p className="break-words text-sm text-slate-400">
        <Link
          href={`/app/projects/${critique.project.id}`}
          className="text-blue-200 underline hover:text-yellow-300"
        >
          {critique.project.name}
        </Link>{" "}
        · {date}
        {critique.project.organizationId && ` · ${personName(critique.user)}`}
      </p>
      <h1 className="mt-2 break-words text-3xl font-medium md:text-4xl">
        {critique.source === "url" && critique.sourceUrl
          ? critique.sourceUrl
          : "Screenshot Critique"}
      </h1>

      {critique.status === "failed" && (
        <div className={clsx(cardClass, "mt-8 max-w-2xl p-5")}>
          <p role="alert" className="text-red-300">
            {critique.error ?? "This critique failed."}
          </p>
          <Link href={again} className={clsx(buttonClass, "mt-4")}>
            Try again
          </Link>
        </div>
      )}

      {critique.status === "running" && (
        <p className={clsx(cardClass, "mt-8 max-w-2xl p-5 text-slate-300")}>
          This critique is still running. Refresh the page in a moment.
        </p>
      )}

      {critique.status === "done" && (
        <>
          <div className="mt-8 flex flex-col gap-6 sm:flex-row sm:items-center">
            <div
              className={clsx(
                cardClass,
                "flex shrink-0 items-baseline gap-1 self-start px-5 py-4",
              )}
            >
              <span
                className={clsx(
                  "text-5xl font-medium tabular-nums",
                  scoreTone(critique.score ?? 0),
                )}
              >
                {critique.score}
              </span>
              <span className="text-slate-400">/ 100</span>
            </div>
            <div className="max-w-2xl">
              <p className="text-slate-200">{critique.summary}</p>
              <p className="mt-2 text-sm text-slate-400">
                Reviewed by {modelName(critique.model)}. AI feedback can be
                wrong; use your judgment.
              </p>
            </div>
          </div>

          <div className="mt-8">
            <CritiqueViewer
              images={critique.images.map(
                ({ id, viewport, width, height }) => ({
                  id,
                  viewport,
                  width,
                  height,
                }),
              )}
              issues={critique.issues ?? []}
            />
          </div>

          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              href={`/app/generator?critique=${critique.id}`}
              className={buttonClass}
            >
              Fix with AI
            </Link>
            <Link href={again} className={buttonClass}>
              Critique a new version
            </Link>
          </div>
        </>
      )}

      {critique.status !== "running" &&
        canDelete(workspace, critique.userId) && (
          <DeleteWork
            kind="critique"
            id={critique.id}
            next={`/app/projects/${critique.project.id}`}
          />
        )}
    </section>
  );
}
