import type { Metadata } from "next";

import AddKeyNotice from "@/components/billing/AddKeyNotice";
import Notice from "@/components/Notice";
import CritiqueForm from "@/components/critic/CritiqueForm";
import CritiqueList from "@/components/critic/CritiqueList";
import { appTitleClass } from "@/components/critic/styles";
import OpenItemWorkspace from "@/components/team/OpenItemWorkspace";
import TeamPlanNotice from "@/components/team/TeamPlanNotice";
import { critic } from "@/content/app";
import { canUseTools } from "@/lib/ai/access";
import { getPayment } from "@/lib/billing/credits";
import { listProjects, listRecentCritiques } from "@/lib/critic/queries";
import { requireSession } from "@/lib/session";
import { getWorkspace, workspaceOfProject } from "@/lib/workspaces";

export const metadata: Metadata = { title: critic.title };

export default async function CriticPage({
  searchParams,
}: {
  searchParams: Promise<{ project?: string }>;
}) {
  const { user } = await requireSession("/app/critic");
  const { project } = await searchParams;
  const workspace =
    (project && (await workspaceOfProject(user.id, project))) ||
    (await getWorkspace());
  const allowed = canUseTools(user.email);
  const [projectRows, recent, payment] = await Promise.all([
    listProjects(workspace),
    listRecentCritiques(workspace),
    allowed ? getPayment(workspace, user.email) : null,
  ]);

  return (
    <section>
      <OpenItemWorkspace teamId={workspace.teamId} />
      <h1 className={appTitleClass}>{critic.title}</h1>
      <p className="mt-4 max-w-2xl text-pretty text-lg text-slate-300">
        {critic.body}
      </p>

      <div className="mt-8 md:mt-10">
        {payment?.needsKey ? (
          <AddKeyNotice />
        ) : payment ? (
          <CritiqueForm
            key={workspace.teamId}
            teamId={workspace.teamId}
            projects={projectRows.map(({ id, name }) => ({ id, name }))}
            defaultProjectId={project}
            payment={payment}
          />
        ) : allowed ? (
          <TeamPlanNotice role={workspace.role} />
        ) : (
          <Notice>{critic.closed}</Notice>
        )}
      </div>

      {recent.length > 0 && (
        <div className="mt-14">
          <h2 className="text-2xl font-medium tracking-[-0.02em]">
            Recent Critiques
          </h2>
          <div className="mt-5">
            <CritiqueList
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
