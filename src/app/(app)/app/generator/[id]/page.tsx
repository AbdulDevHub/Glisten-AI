import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import DeleteWork from "@/components/app/DeleteWork";
import AddKeyNotice from "@/components/billing/AddKeyNotice";
import GeneratorWorkspace from "@/components/generator/GeneratorWorkspace";
import OpenItemWorkspace from "@/components/team/OpenItemWorkspace";
import TeamPlanNotice from "@/components/team/TeamPlanNotice";
import { canUseTools } from "@/lib/ai/access";
import { getPayment } from "@/lib/billing/credits";
import { getGeneration } from "@/lib/generator/queries";
import { requireSession } from "@/lib/session";
import { canDelete, findWorkspace, personName } from "@/lib/workspaces";

export const metadata: Metadata = { title: "Generation" };

export default async function GenerationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user } = await requireSession(`/app/generator/${id}`);
  const generation = await getGeneration(id, user.id);
  const workspace =
    generation &&
    (await findWorkspace(user.id, generation.project.organizationId));
  if (!generation || !workspace) notFound();
  const allowed = canUseTools(user.email);
  const payment = allowed ? await getPayment(workspace, user.email) : null;

  const linkClass = "text-blue-200 underline hover:text-yellow-300";

  return (
    <section>
      <OpenItemWorkspace teamId={workspace.teamId} />
      <p className="break-words text-sm text-slate-400">
        <Link
          href={`/app/projects/${generation.project.id}`}
          className={linkClass}
        >
          {generation.project.name === generation.title
            ? "Project"
            : generation.project.name}
        </Link>
        {generation.critiqueId && (
          <>
            {" · "}
            <Link
              href={`/app/critic/${generation.critiqueId}`}
              className={linkClass}
            >
              Original critique
            </Link>
          </>
        )}
      </p>
      <h1 className="mt-2 break-words text-2xl font-medium md:text-3xl">
        {generation.title}
      </h1>
      {allowed && !payment && (
        <div className="mt-6">
          <TeamPlanNotice role={workspace.role} />
        </div>
      )}
      {payment?.needsKey && (
        <div className="mt-6 max-w-3xl">
          <AddKeyNotice />
        </div>
      )}
      <GeneratorWorkspace
        generationId={generation.id}
        title={generation.title}
        payment={payment?.needsKey ? null : payment}
        initialVersions={generation.versions.map((version) => ({
          number: version.number,
          baseNumber: version.baseNumber,
          prompt: version.prompt,
          reply: version.reply,
          code: version.code,
          status: version.status,
          error: version.error,
          hasReference: version.referencePathname !== null,
          mine: version.userId === user.id,
          author: workspace.teamId ? personName(version.user) : null,
        }))}
      />
      {canDelete(workspace, generation.userId) && (
        <DeleteWork
          kind="generation"
          id={generation.id}
          next={`/app/projects/${generation.project.id}`}
        />
      )}
    </section>
  );
}
