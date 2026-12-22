import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import clsx from "clsx";

import SkyPanel from "@/components/app/SkyPanel";
import { appTitleClass, primaryButtonClass } from "@/components/critic/styles";
import InviteActions from "@/components/team/InviteActions";
import TeamOrbit from "@/components/team/TeamOrbit";
import { roleNames } from "@/lib/roles";
import { requireSession } from "@/lib/session";
import { readInvite } from "@/lib/teams";

export const metadata: Metadata = { title: "Team Invite" };

export default async function InvitePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user } = await requireSession(
    `/app/invite/${encodeURIComponent(id)}`,
  );
  const invite = await readInvite(await headers(), id);

  if (typeof invite === "string") {
    return (
      <InvitePanel title="Team Invite" members={0}>
        <p className="text-pretty text-lg text-blue-50">{invite}</p>
        <p className="mt-3 break-words text-blue-100/80">
          You&apos;re signed in as {user.email}.
        </p>
        <Link href="/app" className={clsx(primaryButtonClass, "mt-8")}>
          Go to the dashboard
        </Link>
      </InvitePanel>
    );
  }

  return (
    <InvitePanel title={`Join ${invite.organizationName}`} members={1}>
      <p className="text-pretty break-words text-lg text-blue-50">
        {invite.inviterEmail} invited you to this team as{" "}
        {invite.role === "admin" ? "an" : "a"}{" "}
        {roleNames[invite.role].toLowerCase()}.
      </p>
      <p className="mt-3 text-pretty text-blue-100/80">
        You&apos;ll share projects and credits. Teammates see your name, your
        email address and what you make in the team, but not your personal
        workspace or API keys.
      </p>
      <InviteActions invitationId={invite.id} />
    </InvitePanel>
  );
}

/** Whoever sent the invite as a star, beside the place that's open. */
function InvitePanel({
  title,
  members,
  children,
}: {
  title: string;
  members: number;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h1 className={appTitleClass}>{title}</h1>
      <SkyPanel className="mt-8 p-6 md:mt-10 md:p-9">
        <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <div className="min-w-0 max-w-lg">{children}</div>
          <TeamOrbit
            members={members}
            invites={members && 1}
            seats={6}
            className="mx-auto w-56 lg:w-full"
          />
        </div>
      </SkyPanel>
    </section>
  );
}
