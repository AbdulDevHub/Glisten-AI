import { Fragment } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import clsx from "clsx";

import DeleteWork from "@/components/app/DeleteWork";
import CritiqueViewer from "@/components/critic/CritiqueViewer";
import RefreshWhileRunning from "@/components/critic/RefreshWhileRunning";
import ScoreArc from "@/components/critic/ScoreArc";
import {
  buttonClass,
  cardClass,
  primaryButtonClass,
  severityStyles,
} from "@/components/critic/styles";
import SkyPanel from "@/components/app/SkyPanel";
import { textLinkClass } from "@/components/textLink";
import OpenItemWorkspace from "@/components/team/OpenItemWorkspace";
import { modelName } from "@/lib/ai/models";
import { severities } from "@/lib/critic/types";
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
  const issues = critique.issues ?? [];
  const again = `/app/critic?project=${critique.project.id}`;

  return (
    <section data-wide={critique.status === "done" || undefined}>
      <OpenItemWorkspace teamId={critique.project.organizationId} />
      <p className="break-words text-slate-400">
        <Link
          href={`/app/projects/${critique.project.id}`}
          className={textLinkClass}
        >
          {critique.project.name}
        </Link>{" "}
        · {date}
        {critique.project.organizationId && ` · ${personName(critique.user)}`}
      </p>
      <h1 className="mt-4 text-pretty text-3xl font-medium tracking-[-0.03em] [overflow-wrap:anywhere] md:text-5xl">
        {critique.source === "url" && critique.sourceUrl
          ? breakable(critique.sourceUrl.replace(/^https?:\/\/|\/$/g, ""))
          : "Screenshot Critique"}
      </h1>

      {critique.status === "failed" && (
        <div className={clsx(cardClass, "mt-8 max-w-2xl p-6")}>
          <p role="alert" className="text-red-300">
            {critique.error ?? "This critique failed."}
          </p>
          <Link href={again} className={clsx(buttonClass, "mt-4")}>
            Try again
          </Link>
        </div>
      )}

      {critique.status === "running" && (
        <div className={clsx(cardClass, "mt-8 max-w-2xl p-6 text-slate-200")}>
          <p role="status">
            This critique is still running. It appears here when it&apos;s done.
          </p>
          <RefreshWhileRunning />
        </div>
      )}

      {critique.status === "done" && (
        <>
          <SkyPanel className="mt-8 grid items-center gap-8 p-6 md:grid-cols-[18rem_minmax(0,1fr)] md:gap-12 md:p-10">
            <ScoreArc score={critique.score ?? 0} />
            <div className="min-w-0 max-w-2xl">
              <p className="text-pretty text-lg text-white md:text-xl">
                {critique.summary}
              </p>
              {issues.length > 0 && (
                <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2">
                  {severities.map((severity) => {
                    const count = issues.filter(
                      (issue) => issue.severity === severity,
                    ).length;
                    return (
                      count > 0 && (
                        <li key={severity} className="flex items-center gap-2">
                          <span
                            className={clsx(
                              "grid size-7 place-items-center rounded-full text-sm font-semibold",
                              severityStyles[severity].pin,
                            )}
                          >
                            {count}
                          </span>
                          {severityStyles[severity].label}
                        </li>
                      )
                    );
                  })}
                </ul>
              )}
              <div className="mt-7 flex flex-wrap gap-3">
                {issues.length > 0 && (
                  <Link
                    href={`/app/generator?critique=${critique.id}`}
                    className={primaryButtonClass}
                  >
                    Fix with AI
                  </Link>
                )}
                <Link href={again} className={clsx(buttonClass, "min-h-12")}>
                  Critique a new version
                </Link>
              </div>
              <p className="mt-6 text-sm text-blue-100/80">
                Reviewed by {modelName(critique.model)}. AI feedback can be
                wrong; use your judgment.
              </p>
            </div>
          </SkyPanel>

          <div className="mt-10">
            <CritiqueViewer
              images={critique.images.map(
                ({ id, viewport, width, height }) => ({
                  id,
                  viewport,
                  width,
                  height,
                }),
              )}
              issues={issues}
            />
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

/** An address that wraps after its dots and slashes, not inside a word. */
function breakable(address: string) {
  return address.split(/(?<=[./?&])/).map((part, i) => (
    <Fragment key={i}>
      {part}
      <wbr />
    </Fragment>
  ));
}
