import "server-only";

import { cache } from "react";
import { and, asc, eq, inArray, isNull, or, type SQL } from "drizzle-orm";

import { db, schema } from "@/lib/db";
import { InputError } from "@/lib/errors";
import { canManagePeople, type Role } from "@/lib/roles";
import { getSession } from "@/lib/session";

/** Where someone is working: their own space (no teamId) or a team's. */
export type Workspace = {
  userId: string;
  teamId: string | null;
  name: string;
  role: Role;
};

/** Someone's place in a team, or null when they aren't in it. */
export async function findWorkspace(
  userId: string,
  teamId: string | null | undefined,
): Promise<Workspace | null> {
  if (!teamId) {
    return { userId, teamId: null, name: "Personal", role: "owner" };
  }
  const row = await db.query.member.findFirst({
    where: and(
      eq(schema.member.userId, userId),
      eq(schema.member.organizationId, teamId),
    ),
    with: { organization: { columns: { name: true } } },
  });
  return row
    ? { userId, teamId, name: row.organization.name, role: row.role }
    : null;
}

/**
 * The workspace that's open. Membership is checked every time, so someone
 * who was removed from a team is back in their own space at once.
 */
export const getWorkspace = cache(async (): Promise<Workspace> => {
  const session = await getSession();
  if (!session) throw new Error("getWorkspace needs a signed-in person.");
  const { activeOrganizationId, userId } = session.session;
  return (
    (await findWorkspace(userId, activeOrganizationId)) ??
    (await findWorkspace(userId, null))!
  );
});

/** The teams someone belongs to, for the workspace switcher. */
export async function listTeams(userId: string) {
  const rows = await db.query.member.findMany({
    where: eq(schema.member.userId, userId),
    orderBy: asc(schema.member.createdAt),
    columns: { role: true },
    with: { organization: { columns: { id: true, name: true } } },
  });
  return rows.map(({ role, organization }) => ({ ...organization, role }));
}

/** Projects that belong to a workspace: what its lists show. */
export function inWorkspace({ userId, teamId }: Workspace) {
  return teamId
    ? eq(schema.project.organizationId, teamId)
    : and(
        eq(schema.project.userId, userId),
        isNull(schema.project.organizationId),
      );
}

/**
 * Projects someone may open: their own, and those of every team they're in,
 * whichever workspace is open. Critiques, generations and images follow their
 * project.
 */
export function canOpen(userId: string) {
  return or(
    and(
      eq(schema.project.userId, userId),
      isNull(schema.project.organizationId),
    ),
    inArray(
      schema.project.organizationId,
      db
        .select({ id: schema.member.organizationId })
        .from(schema.member)
        .where(eq(schema.member.userId, userId)),
    ),
  );
}

/** A subquery of project IDs, for tables that point at a project. */
export function projectIds(where: SQL | undefined) {
  return db.select({ id: schema.project.id }).from(schema.project).where(where);
}

/** The workspace a project is in, if this person may open it. */
export async function workspaceOfProject(userId: string, projectId: string) {
  const project = await db.query.project.findFirst({
    where: and(eq(schema.project.id, projectId), canOpen(userId)),
    columns: { organizationId: true },
  });
  return project ? findWorkspace(userId, project.organizationId) : null;
}

/**
 * The workspace a new run belongs to, and so who pays for it: the project's
 * when there is one, otherwise the one the form was opened in.
 */
export async function workspaceForRun(
  userId: string,
  { projectId, teamId }: { projectId?: string; teamId?: string },
) {
  const workspace = projectId
    ? await workspaceOfProject(userId, projectId)
    : await findWorkspace(userId, teamId);
  if (!workspace) {
    throw new InputError(
      projectId
        ? "That project doesn't exist."
        : "You're no longer in that team. Reload the page.",
    );
  }
  return workspace;
}

/** Whoever made something may delete it, and so may a team's managers. */
export function canDelete(
  { userId, role }: Workspace,
  authorId: string | null,
) {
  return authorId === userId || canManagePeople(role);
}

/** How a person is shown to their teammates. Null: they deleted their account. */
export function personName(person: { name: string; email: string } | null) {
  return person ? person.name || person.email : "Former member";
}
