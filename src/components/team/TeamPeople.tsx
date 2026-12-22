"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";

import ConfirmButton from "@/components/app/ConfirmButton";
import {
  cardClass,
  inputClass,
  panelClass,
  primaryButtonClass,
  quietButtonClass,
  sectionTitleClass,
} from "@/components/critic/styles";
import { roleNames, type Role } from "@/lib/roles";
import { sendJson } from "@/lib/send-json";

type Member = {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: Role;
};
type Invite = {
  id: string;
  email: string;
  role: Role | null;
  expires: string;
};

/** A team's members and open invites, with the controls this person has. */
export default function TeamPeople({
  team,
  userId,
  members,
  invites,
  canManage,
  canInvite,
}: {
  team: { id: string; name: string };
  userId: string;
  members: Member[];
  invites: Invite[];
  /** Change roles, remove people and cancel invites. */
  canManage: boolean;
  /** There's a plan with a free seat. */
  canInvite: boolean;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("member");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ error?: string; ok?: string }>({});
  const [fromForm, setFromForm] = useState(false);
  const isOwner = members.some(
    (m) => m.userId === userId && m.role === "owner",
  );

  async function run<T>(change: () => Promise<T>, form = false) {
    setBusy(true);
    setMessage({});
    setFromForm(form);
    try {
      const result = await change();
      router.refresh();
      return result;
    } catch (err) {
      setMessage({
        error: err instanceof Error ? err.message : "Something went wrong.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function invite(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const sent = await run(
      () =>
        sendJson<{ emailed: boolean }>("/api/team/invites", "POST", {
          teamId: team.id,
          email,
          role,
        }),
      true,
    );
    if (!sent) return;
    setMessage({
      ok: sent.emailed
        ? `Invite sent to ${email}.`
        : `The invite is ready, but the email couldn't be sent. Use "Copy invite link" and send it to ${email} yourself.`,
    });
    setEmail("");
  }

  async function copyLink(id: string) {
    setFromForm(false);
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/app/invite/${id}`,
      );
      setMessage({ ok: "Link copied. It only works for that email address." });
    } catch {
      setMessage({ error: "Your browser blocked copying." });
    }
  }

  // Shown next to what it's about: the invite form, or the lists.
  const notice = (
    <>
      {message.error && (
        <p role="alert" className="mt-4 text-sm text-red-300">
          {message.error}
        </p>
      )}
      {message.ok && (
        <p role="status" className="mt-4 break-words text-sm text-emerald-300">
          {message.ok}
        </p>
      )}
    </>
  );

  return (
    <>
      {canInvite && (
        <form onSubmit={invite} className={clsx(panelClass, "mt-4")}>
          <h2 className={sectionTitleClass}>Invite Someone</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_10rem]">
            <label className="block">
              <span className="font-medium">Email</span>
              <input
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@example.com"
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="font-medium">Role</span>
              <select
                value={role}
                onChange={(event) => setRole(event.target.value as Role)}
                className={inputClass}
              >
                <option value="member">{roleNames.member}</option>
                <option value="admin">{roleNames.admin}</option>
              </select>
            </label>
          </div>
          <p className="mt-3 text-pretty text-slate-300">
            Members use the tools. Admins can also invite and remove people.
          </p>
          <button
            type="submit"
            disabled={busy}
            className={clsx(primaryButtonClass, "mt-5")}
          >
            {busy ? "Working…" : "Send invite"}
          </button>
        </form>
      )}

      {fromForm && notice}

      <h2 className={clsx(sectionTitleClass, "mt-14")}>Members</h2>
      <ul className={clsx(cardClass, "mt-5 divide-y divide-slate-100/10 px-5")}>
        {members.map((member) => {
          const editable = canManage && member.role !== "owner";
          const me = member.userId === userId;
          return (
            <li
              key={member.id}
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-4 lg:py-3"
            >
              <span
                aria-hidden
                className={clsx(
                  "grid size-11 shrink-0 place-items-center rounded-full text-lg font-medium",
                  member.role === "owner"
                    ? "bg-[#ffd057] text-[#0b0d24]"
                    : "bg-[#161d5c] text-blue-100",
                )}
              >
                {Array.from(member.name)[0].toUpperCase()}
              </span>
              <div className="min-w-0 flex-1 basis-40">
                <p className="break-words text-white">
                  {member.name}
                  {me && <span className="text-slate-400"> (you)</span>}
                </p>
                {member.name !== member.email && (
                  <p className="break-words text-sm text-slate-400">
                    {member.email}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-5">
                {editable ? (
                  <select
                    aria-label={`Role of ${member.name}`}
                    value={member.role}
                    disabled={busy}
                    onChange={(event) =>
                      void run(() =>
                        sendJson("/api/team/members", "PATCH", {
                          teamId: team.id,
                          memberId: member.id,
                          role: event.target.value,
                        }),
                      )
                    }
                    className={clsx(inputClass, "!mt-0 !w-auto text-sm")}
                  >
                    <option value="member">{roleNames.member}</option>
                    <option value="admin">{roleNames.admin}</option>
                  </select>
                ) : (
                  <span className="text-slate-300">
                    {roleNames[member.role]}
                  </span>
                )}
                {isOwner && !me && (
                  <ConfirmButton
                    label="Make owner"
                    question={`Hand the team to ${member.name}? You'll become an admin. A plan ends at its next renewal unless they add a card, and they'll see past invoices.`}
                    confirm="Yes, hand over"
                    disabled={busy}
                    onConfirm={() =>
                      void run(() =>
                        sendJson("/api/team/owner", "POST", {
                          teamId: team.id,
                          memberId: member.id,
                        }),
                      )
                    }
                  />
                )}
                {editable && !me && (
                  <ConfirmButton
                    label="Remove"
                    question="Their work stays with the team."
                    confirm="Yes, remove"
                    disabled={busy}
                    onConfirm={() =>
                      void run(() =>
                        sendJson("/api/team/members", "DELETE", {
                          teamId: team.id,
                          memberId: member.id,
                        }),
                      )
                    }
                  />
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {canManage && invites.length > 0 && (
        <>
          <h2 className={clsx(sectionTitleClass, "mt-14")}>Open Invites</h2>
          <ul
            className={clsx(
              cardClass,
              "mt-5 divide-y divide-slate-100/10 px-5",
            )}
          >
            {invites.map(({ id, email: invited, role: as, expires }) => (
              <li
                key={id}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-4 lg:py-3"
              >
                <div className="min-w-0">
                  <p className="break-words text-white">{invited}</p>
                  <p className="text-sm text-slate-400">
                    {roleNames[as ?? "member"]} · expires {expires}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-x-4">
                  <button
                    type="button"
                    onClick={() => void copyLink(id)}
                    className={clsx(quietButtonClass, "text-sm")}
                  >
                    Copy invite link
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void run(() =>
                        sendJson("/api/team/invites", "DELETE", {
                          teamId: team.id,
                          invitationId: id,
                        }),
                      )
                    }
                    className={clsx(quietButtonClass, "text-sm")}
                  >
                    Cancel invite
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {!fromForm && notice}

      {!isOwner && (
        <div className="mt-8">
          <ConfirmButton
            label="Leave this team"
            question="You'll lose access to its projects, and your work stays."
            confirm="Yes, leave"
            disabled={busy}
            onConfirm={() =>
              void run(() =>
                sendJson("/api/team/leave", "POST", { teamId: team.id }),
              )
            }
          />
        </div>
      )}
    </>
  );
}
