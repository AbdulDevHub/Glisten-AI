import type { Metadata } from "next";

import { appTitleClass } from "@/components/critic/styles";
import GenerationList from "@/components/generator/GenerationList";
import GeneratorForm from "@/components/generator/GeneratorForm";
import AddKeyNotice from "@/components/billing/AddKeyNotice";
import Notice from "@/components/Notice";
import OpenItemWorkspace from "@/components/team/OpenItemWorkspace";
import TeamPlanNotice from "@/components/team/TeamPlanNotice";
import { generator } from "@/content/app";
import { canUseTools } from "@/lib/ai/access";
import { getPayment } from "@/lib/billing/credits";
import { getCritique, listProjects } from "@/lib/critic/queries";
import { listRecentGenerations } from "@/lib/generator/queries";
import { requireSession } from "@/lib/session";
import { getWorkspace, workspaceOfProject } from "@/lib/workspaces";

export const metadata: Metadata = { title: generator.title };

export default async function GeneratorPage({
  searchParams,
}: {
  searchParams: Promise<{ project?: string; critique?: string }>;
}) {
  const { user } = await requireSession("/app/generator");
  const { project, critique: critiqueId } = await searchParams;
  const critique = critiqueId
    ? await getCritique(critiqueId, user.id)
    : undefined;
  const source = critique?.project.id ?? project;
  const workspace =
    (source && (await workspaceOfProject(user.id, source))) ||
    (await getWorkspace());
  const allowed = canUseTools(user.email);
  const [projects, recent, payment] = await Promise.all([
    listProjects(workspace),
    listRecentGenerations(workspace),
    allowed ? getPayment(workspace, user.email) : null,
  ]);

  return (
    <section>
      <OpenItemWorkspace teamId={workspace.teamId} />
      <h1 className={appTitleClass}>{generator.title}</h1>
      <p className="mt-4 max-w-2xl text-pretty text-lg text-slate-300">
        {generator.body}
      </p>

      <div className="mt-8 md:mt-10">
        {payment?.needsKey ? (
          <AddKeyNotice />
        ) : payment ? (
          <GeneratorForm
            key={`${workspace.teamId} ${critique?.id}`}
            teamId={workspace.teamId}
            projects={projects.map(({ id, name }) => ({ id, name }))}
            defaultProjectId={project}
            payment={payment}
            critique={
              critique?.status === "done"
                ? {
                    id: critique.id,
                    projectName: critique.project.name,
                    issueCount: critique.issues?.length ?? 0,
                  }
                : undefined
            }
          />
        ) : allowed ? (
          <TeamPlanNotice role={workspace.role} />
        ) : (
          <Notice>{generator.closed}</Notice>
        )}
      </div>

      {recent.length > 0 && (
        <div className="mt-14">
          <h2 className="text-2xl font-medium tracking-[-0.02em]">
            Recent Generations
          </h2>
          <div className="mt-5">
            <GenerationList
              items={recent}
              className="lg:grid-cols-2"
              showAuthor={workspace.teamId !== null}
            />
          </div>
        </div>
      )}
    </section>
  );
}
