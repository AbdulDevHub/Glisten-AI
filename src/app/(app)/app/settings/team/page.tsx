import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";

import { cardClass } from "@/components/critic/styles";
import DeleteForm from "@/components/app/DeleteForm";
import Notice from "@/components/Notice";
import TeamName from "@/components/team/TeamName";
import TeamPeople from "@/components/team/TeamPeople";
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
      <div className={clsx(cardClass, "p-5")}>
        <h2 className="text-xl font-medium">Create a Team</h2>
        <p className="mt-2 text-slate-300">
          {copy.create} Team is {priceLabel(TEAM)} per seat each month, and you
          choose the seats next.
        </p>
        <TeamName />
      </div>
    );
  }

  const { teamId, name, role } = workspace;
  const canManage = canUseTools(user.email) && canManagePeople(role);
  const full = team.usedSeats >= team.seats;
  return (
    <>
      <div className={clsx(cardClass, "p-5")}>
        <h2 className="break-words text-xl font-medium">{name}</h2>
        <p className="mt-2 text-slate-300">
          {team.seats === 0
            ? copy.readOnly
            : `${team.usedSeats} of ${team.seats} seats in use, counting open invites.`}
        </p>
        {canManage && full && (
          <p className="mt-2 text-sm text-slate-400">
            {canManageBilling(role) ? (
              <Link
                href="/app/settings/billing"
                className="text-blue-200 underline hover:text-yellow-300"
              >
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
