import "server-only";

import { and, eq } from "drizzle-orm";

import { getSubscription } from "@/lib/billing/account";
import { db, schema } from "@/lib/db";
import { InputError } from "@/lib/errors";
import { inWorkspace, type Workspace } from "@/lib/workspaces";

/** Returns the workspace's chosen project, or creates one there. */
export async function resolveProject(
  workspace: Workspace,
  {
    projectId,
    projectName,
    fallbackName,
  }: { projectId?: string; projectName?: string; fallbackName: string },
) {
  if (projectId) {
    const existing = await db.query.project.findFirst({
      where: and(eq(schema.project.id, projectId), inWorkspace(workspace)),
      columns: { id: true },
    });
    if (!existing) throw new InputError("That project doesn't exist.");
    return existing.id;
  }

  const id = crypto.randomUUID();
  const name = projectName?.trim().slice(0, 80) || fallbackName;
  await db.insert(schema.project).values({
    id,
    userId: workspace.userId,
    organizationId: workspace.teamId,
    name,
  });
  return id;
}

/** Shares someone's own project with a team. There's no way back. */
export async function moveToTeam(projectId: string, team: Workspace) {
  if (!team.teamId) throw new InputError("Choose a team.");
  if (!(await getSubscription({ teamId: team.teamId }))) {
    throw new InputError("That team needs an active plan first.", 402);
  }
  const personal = { ...team, teamId: null };
  const [moved] = await db
    .update(schema.project)
    .set({ organizationId: team.teamId })
    .where(and(eq(schema.project.id, projectId), inWorkspace(personal)))
    .returning({ id: schema.project.id });
  if (!moved) throw new InputError("That project isn't yours to move.", 404);
}
