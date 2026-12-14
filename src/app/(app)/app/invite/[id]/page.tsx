import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import clsx from "clsx";

import { buttonClass, cardClass } from "@/components/critic/styles";
import InviteActions from "@/components/team/InviteActions";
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
      <section className="max-w-2xl">
        <h1 className="text-3xl font-medium md:text-4xl">Team Invite</h1>
        <div className={clsx(cardClass, "mt-8 p-5")}>
          <p className="text-slate-300">{invite}</p>
          <p className="mt-2 break-words text-sm text-slate-400">
            You&apos;re signed in as {user.email}.
          </p>
          <Link href="/app" className={clsx(buttonClass, "mt-4")}>
            Go to the dashboard
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-2xl">
      <h1 className="break-words text-3xl font-medium md:text-4xl">
        Join {invite.organizationName}
      </h1>
      <div className={clsx(cardClass, "mt-8 p-5")}>
        <p className="break-words text-slate-300">
          {invite.inviterEmail} invited you to this team as{" "}
          {invite.role === "admin" ? "an" : "a"}{" "}
          {roleNames[invite.role].toLowerCase()}.
        </p>
        <p className="mt-2 text-sm text-slate-400">
          You&apos;ll share projects and credits. Teammates see your name, your
          email address and what you make in the team, but not your personal
          workspace or API keys.
        </p>
        <InviteActions invitationId={invite.id} />
      </div>
    </section>
  );
}
