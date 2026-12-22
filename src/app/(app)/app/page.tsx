import Link from "next/link";

import CritiqueList from "@/components/critic/CritiqueList";
import GenerationList from "@/components/generator/GenerationList";
import ScoreSky from "@/components/dashboard/ScoreSky";
import ToolCards from "@/components/dashboard/ToolCards";
import { textLinkClass } from "@/components/textLink";
import { listRecentCritiques, listScoreHistory } from "@/lib/critic/queries";
import { listRecentGenerations } from "@/lib/generator/queries";
import { requireSession } from "@/lib/session";
import { listInvitesFor } from "@/lib/teams";
import { getWorkspace } from "@/lib/workspaces";

export default async function DashboardPage() {
  const { user } = await requireSession();
  const firstName = user.name?.split(" ")[0];
  const workspace = await getWorkspace();
  const [critiques, scores, generations, invites] = await Promise.all([
    listRecentCritiques(workspace, 5),
    listScoreHistory(workspace),
    listRecentGenerations(workspace, 5),
    user.emailVerified ? listInvitesFor(user.email) : [],
  ]);
  const inTeam = workspace.teamId !== null;

  return (
    <section>
      <h1 className="text-balance break-words text-4xl font-medium tracking-[-0.03em] md:text-6xl">
        Welcome{firstName ? `, ${firstName}` : ""}
      </h1>

      {invites.map(({ id, team }) => (
        <p
          key={id}
          className="mt-6 max-w-2xl break-words rounded-lg border border-yellow-200/30 bg-yellow-100/5 px-4 py-3 text-sm text-yellow-100"
        >
          You&apos;re invited to join {team}.{" "}
          <Link href={`/app/invite/${id}`} className={textLinkClass}>
            See the invite
          </Link>
        </p>
      ))}

      <div className="mt-8 grid gap-4 md:mt-10">
        <ToolCards />
        <ScoreSky key={workspace.teamId} projects={scores} />
      </div>

      <div className="mt-14 grid items-start gap-x-8 gap-y-12 lg:grid-cols-2">
        {critiques.length > 0 && (
          <div className="min-w-0">
            <h2 className="text-2xl font-medium tracking-[-0.02em]">
              Recent Critiques
            </h2>
            <div className="mt-5">
              <CritiqueList items={critiques} showAuthor={inTeam} />
            </div>
          </div>
        )}
        {generations.length > 0 && (
          <div className="min-w-0">
            <h2 className="text-2xl font-medium tracking-[-0.02em]">
              Recent Generations
            </h2>
            <div className="mt-5">
              <GenerationList items={generations} showAuthor={inTeam} />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
