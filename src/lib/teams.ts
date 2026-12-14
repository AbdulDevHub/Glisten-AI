import "server-only";

import { APIError } from "better-auth/api";
import { and, asc, count, eq, gt } from "drizzle-orm";

import { auth } from "@/lib/auth";
import { getSubscription, lockAccount, type Tx } from "@/lib/billing/account";
import { countUsedSeats, openInvites } from "@/lib/billing/seats";
import { handOverCustomer } from "@/lib/billing/stripe";
import { syncSubscription } from "@/lib/billing/webhook";
import { db, schema } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { InputError } from "@/lib/errors";
import {
  canManageBilling,
  canManagePeople,
  type AssignableRole,
} from "@/lib/roles";
import { personName, type Workspace } from "@/lib/workspaces";

/**
 * Team changes. Better Auth stores teams and checks roles; its own web
 * endpoints are off (see auth.ts), so every change comes through here and
 * the seat rules can't be skipped. `headers` carry the signed-in session.
 */

/** Includes cancelled ones, so inviting can't be used to send spam. */
const MAX_INVITES_PER_DAY = 50;

const MESSAGES: Record<string, string> = {
  INVITATION_NOT_FOUND: "That invite has expired or was cancelled.",
  YOU_ARE_NOT_THE_RECIPIENT_OF_THE_INVITATION:
    "This invite is for another email address. Sign in with the one it was sent to.",
  USER_IS_ALREADY_A_MEMBER_OF_THIS_ORGANIZATION:
    "That person is already in the team.",
  USER_IS_ALREADY_INVITED_TO_THIS_ORGANIZATION:
    "That person already has an invite. Cancel it to send a new one.",
  YOU_CANNOT_LEAVE_THE_ORGANIZATION_AS_THE_ONLY_OWNER:
    "The owner can't leave or be removed.",
  YOU_HAVE_REACHED_THE_MAXIMUM_NUMBER_OF_ORGANIZATIONS:
    "You're already in the most teams one person can have.",
  INVITER_IS_NO_LONGER_A_MEMBER_OF_THE_ORGANIZATION:
    "Whoever sent this invite has left the team. Ask for a new one.",
  MEMBER_NOT_FOUND: "That person isn't in the team.",
  INVALID_EMAIL: "Enter a valid email address.",
};

/** Runs a Better Auth call and turns its errors into ones we can show. */
async function call<T>(request: Promise<T>) {
  try {
    return await request;
  } catch (error) {
    if (!(error instanceof APIError) || error.statusCode >= 500) throw error;
    const code = error.body?.code ?? "";
    throw new InputError(
      MESSAGES[code] ?? "You can't make that change to this team.",
      error.statusCode,
    );
  }
}

export function toTeamName(value: unknown) {
  const name =
    typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
  if (!name) throw new InputError("Give the team a name.");
  if (name.length > 60) {
    throw new InputError("Keep the team's name under 60 characters.");
  }
  return name;
}

function managedTeam({ teamId, role }: Workspace) {
  if (!teamId || !canManagePeople(role)) {
    throw new InputError("Only the owner or an admin can do that.", 403);
  }
  return teamId;
}

/** Creates a team, owned by whoever is signed in, and opens it. */
export async function createTeam(headers: Headers, name: string) {
  const team = await call(
    auth.api.createOrganization({
      headers,
      body: { name, slug: crypto.randomUUID() },
    }),
  );
  return team.id;
}

export async function renameTeam(
  headers: Headers,
  workspace: Workspace,
  name: string,
) {
  const organizationId = managedTeam(workspace);
  await call(
    auth.api.updateOrganization({
      headers,
      body: { organizationId, data: { name } },
    }),
  );
}

/** Opens a team, or the personal workspace with null. */
export async function switchWorkspace(headers: Headers, teamId: string | null) {
  await call(
    auth.api.setActiveOrganization({
      headers,
      body: { organizationId: teamId },
    }),
  );
}

/**
 * Runs a change while the team's seats can't change underneath it, after
 * checking that `used` (with this change) fits the seats that were paid for.
 */
async function withinSeats<T>(
  teamId: string,
  used: (tx: Tx) => Promise<number>,
  change: () => Promise<T>,
) {
  return db.transaction(async (tx) => {
    await lockAccount(tx, { teamId });
    const plan = await getSubscription({ teamId }, tx);
    if (!plan) {
      throw new InputError("This team has no active plan right now.", 402);
    }
    if ((await used(tx)) > plan.seats) {
      throw new InputError(
        "Every seat is taken. The owner can add seats under Billing.",
        409,
      );
    }
    return change();
  });
}

/** Invites someone and emails them. The link works even if the email fails. */
export async function inviteMember(
  headers: Headers,
  workspace: Workspace,
  {
    email,
    role,
    inviter,
    origin,
  }: { email: string; role: AssignableRole; inviter: string; origin: string },
) {
  const teamId = managedTeam(workspace);
  const invitation = await withinSeats(
    teamId,
    async (tx) => {
      const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const [sent] = await tx
        .select({ count: count() })
        .from(schema.invitation)
        .where(
          and(
            eq(schema.invitation.organizationId, teamId),
            gt(schema.invitation.createdAt, dayAgo),
          ),
        );
      if (sent.count >= MAX_INVITES_PER_DAY) {
        throw new InputError("That's enough invites for today.", 429);
      }
      const { members, invites } = await countUsedSeats(teamId, tx);
      return members + invites + 1;
    },
    () =>
      call(
        auth.api.createInvitation({
          headers,
          body: { email, role, organizationId: teamId },
        }),
      ),
  );

  const emailed = await sendEmail({
    to: invitation.email,
    subject: `Join ${workspace.name} on Glisten AI`,
    text: `${inviter} invited you to the team "${workspace.name}" on Glisten AI.\n\nAccept the invite:\n${origin}/app/invite/${invitation.id}\n\nSign in with this email address. The link works for 7 days. If you didn't expect this, you can ignore it.`,
  }).catch((error: unknown) => {
    console.error("[teams] couldn't send an invite:", error);
    return false;
  });
  return { emailed };
}

export async function cancelInvite(
  headers: Headers,
  workspace: Workspace,
  invitationId: string,
) {
  managedTeam(workspace);
  await call(auth.api.cancelInvitation({ headers, body: { invitationId } }));
}

/** An invite for whoever is signed in, or why it can't be shown. */
export async function readInvite(headers: Headers, id: string) {
  try {
    return await call(auth.api.getInvitation({ headers, query: { id } }));
  } catch (error) {
    if (error instanceof InputError) return error.message;
    throw error;
  }
}

/** Open invites waiting for an email address. Pass a verified one only. */
export async function listInvitesFor(email: string) {
  return db
    .select({ id: schema.invitation.id, team: schema.organization.name })
    .from(schema.invitation)
    .innerJoin(
      schema.organization,
      eq(schema.organization.id, schema.invitation.organizationId),
    )
    .where(
      and(
        eq(schema.invitation.email, email.toLowerCase()),
        eq(schema.invitation.status, "pending"),
        gt(schema.invitation.expiresAt, new Date()),
      ),
    );
}

/** Joins the team and opens it. Better Auth checks who the invite is for. */
export async function acceptInvite(headers: Headers, invitationId: string) {
  const invite = await db.query.invitation.findFirst({
    where: eq(schema.invitation.id, invitationId),
    columns: { organizationId: true },
  });
  if (!invite) throw new InputError(MESSAGES.INVITATION_NOT_FOUND, 404);
  await withinSeats(
    invite.organizationId,
    // The invite held a seat until now, so only members count.
    async (tx) => (await countUsedSeats(invite.organizationId, tx)).members + 1,
    () => call(auth.api.acceptInvitation({ headers, body: { invitationId } })),
  );
}

export async function declineInvite(headers: Headers, invitationId: string) {
  await call(auth.api.rejectInvitation({ headers, body: { invitationId } }));
}

export async function changeRole(
  headers: Headers,
  workspace: Workspace,
  memberId: string,
  role: AssignableRole,
) {
  const organizationId = managedTeam(workspace);
  await call(
    auth.api.updateMemberRole({
      headers,
      body: { memberId, role, organizationId },
    }),
  );
}

/** Removes someone. Their projects in the team stay with the team. */
export async function removeMember(
  headers: Headers,
  workspace: Workspace,
  memberId: string,
) {
  const organizationId = managedTeam(workspace);
  await call(
    auth.api.removeMember({
      headers,
      body: { memberIdOrEmail: memberId, organizationId },
    }),
  );
}

export async function leaveTeam(headers: Headers, { teamId }: Workspace) {
  if (!teamId) throw new InputError("You can't leave your own workspace.");
  await call(
    auth.api.leaveOrganization({ headers, body: { organizationId: teamId } }),
  );
}

/**
 * Makes a member the owner, and the old owner an admin. The new owner is never
 * charged for it (see handOverCustomer); they can renew the plan themselves.
 */
export async function handOver(
  { userId, teamId, role }: Workspace,
  memberId: string,
) {
  if (!teamId || !canManageBilling(role)) {
    throw new InputError("Only the team's owner can do that.", 403);
  }
  const inTeam = eq(schema.member.organizationId, teamId);
  const next = await db.query.member.findFirst({
    where: and(eq(schema.member.id, memberId), inTeam),
    with: { user: { columns: { email: true } } },
  });
  if (!next || next.userId === userId) {
    throw new InputError(MESSAGES.MEMBER_NOT_FOUND, 404);
  }
  await db.transaction(async (tx) => {
    // The person first, so they can't delete their account at the same time.
    await lockAccount(tx, { userId: next.userId });
    await lockAccount(tx, { teamId });
    const [owner] = await tx
      .update(schema.member)
      .set({ role: "admin" })
      .where(
        and(
          inTeam,
          eq(schema.member.userId, userId),
          eq(schema.member.role, "owner"),
        ),
      )
      .returning({ id: schema.member.id });
    const [promoted] = await tx
      .update(schema.member)
      .set({ role: "owner" })
      .where(and(inTeam, eq(schema.member.id, memberId)))
      .returning({ id: schema.member.id });
    if (!owner || !promoted) {
      throw new InputError("The team has changed. Reload the page.", 409);
    }
    await handOverCustomer(teamId, next.user.email);
    const plan = await getSubscription({ teamId }, tx);
    if (plan) await syncSubscription(tx, { teamId }, plan.id);
  });
}

/** Everyone in a team, and for its managers the invites still open. */
export async function readTeam({ teamId, role }: Workspace) {
  if (!teamId) return null;
  const [members, invites, plan] = await Promise.all([
    db.query.member.findMany({
      where: eq(schema.member.organizationId, teamId),
      orderBy: asc(schema.member.createdAt),
      columns: { id: true, role: true, userId: true },
      with: { user: { columns: { name: true, email: true } } },
    }),
    db.query.invitation.findMany({
      where: openInvites(teamId),
      orderBy: asc(schema.invitation.createdAt),
      columns: { id: true, email: true, role: true, expiresAt: true },
    }),
    getSubscription({ teamId }),
  ]);
  return {
    members: members.map(({ user, ...member }) => ({
      ...member,
      name: personName(user),
      email: user.email,
    })),
    invites: canManagePeople(role) ? invites : [],
    usedSeats: members.length + invites.length,
    seats: plan?.seats ?? 0,
  };
}
