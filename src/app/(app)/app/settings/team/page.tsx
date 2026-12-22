import type { Metadata } from "next";
import Link from "next/link";

import DeleteForm from "@/components/app/DeleteForm";
import SkyPanel from "@/components/app/SkyPanel";
import Notice from "@/components/Notice";
import TeamName from "@/components/team/TeamName";
import TeamOrbit from "@/components/team/TeamOrbit";
import TeamPeople from "@/components/team/TeamPeople";
import { textLinkClass } from "@/components/textLink";
import { team as copy } from "@/content/app";
import { canBuy, canUseTools } from "@/lib/ai/access";
import { priceLabel, TEAM } from "@/lib/billing/costs";
import { canManageBilling, canManagePeople } from "@/lib/roles";
import { requireSession } from "@/lib/session";
import { readTeam } from "@/lib/teams";
import { getWorkspace } from "@/lib/workspaces";

export const metadata: Metadata = { title: "Team" };

export default async function TeamPage() {
  const { user } = await requireSession("/app/settings/team");
  const workspace = await getWorkspace();
  const team = await readTeam(workspace);

  if (!team || !workspace.teamId) {
    if (!canBuy(user.email)) return <Notice>{copy.closed}</Notice>;
    return (
      <SkyPanel className="p-6 md:p-9">
        <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_16rem]">
          <div>
            <h2 className="text-3xl font-medium tracking-[-0.03em]">
              Create a Team
            </h2>
            <p className="mt-4 max-w-lg text-pretty text-slate-200">
              {copy.create} Team is {priceLabel(TEAM)} per seat each month, and
              you choose the seats next.
            </p>
            <TeamName />
          </div>
          <TeamOrbit members={1} seats={6} className="mx-auto w-52 lg:w-full" />
        </div>
      </SkyPanel>
    );
  }

  const { teamId, name, role } = workspace;
  const canManage = canUseTools(user.email) && canManagePeople(role);
  const full = team.usedSeats >= team.seats;
  return (
    <>
      <SkyPanel className="p-6 md:p-9">
        <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_16rem]">
          <div className="min-w-0">
            <h2 className="break-words text-3xl font-medium tracking-[-0.03em] md:text-4xl">
              {name}
            </h2>
            <p className="mt-4 max-w-lg text-pretty text-lg text-blue-50">
              {team.seats === 0
                ? copy.readOnly
                : `${team.usedSeats} of ${team.seats} seats in use, counting open invites.`}
            </p>
            {canManage && full && (
              <p className="mt-3 text-blue-100/80">
                {canManageBilling(role) ? (
                  <Link href="/app/settings/billing" className={textLinkClass}>
                    {team.seats === 0
                      ? "Choose seats and subscribe"
                      : "Add seats to invite more people"}
                  </Link>
                ) : (
                  "To invite more people, ask the owner to add seats."
                )}
              </p>
            )}
            {canManage && <TeamName key={name} team={{ id: teamId, name }} />}
          </div>
          <TeamOrbit
            members={team.members.length}
            // Members only learn about open invites from the seat count above.
            invites={
              canManage || team.seats > 0
                ? team.usedSeats - team.members.length
                : 0
            }
            seats={team.seats}
            className="mx-auto w-52 lg:w-full"
          />
        </div>
      </SkyPanel>

      <TeamPeople
        key={teamId}
        team={{ id: teamId, name }}
        userId={user.id}
        members={team.members}
        invites={team.invites.map(({ expiresAt, ...invite }) => ({
          ...invite,
          expires: expiresAt.toLocaleDateString("en", { dateStyle: "medium" }),
        }))}
        canManage={canManage}
        canInvite={canManage && !full}
      />

      {canManageBilling(role) && (
        <DeleteForm key={name} expected={name} teamId={teamId}>
          <p>
            Deletes the team with all its projects, for everyone and for good.
            {team.seats > 0 &&
              " Its plan ends now without a refund, and unused credits are lost."}
          </p>
        </DeleteForm>
      )}
    </>
  );
}
