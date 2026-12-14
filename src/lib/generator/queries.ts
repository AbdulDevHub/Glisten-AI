import "server-only";

import { and, asc, desc, eq, inArray } from "drizzle-orm";

import { db, schema } from "@/lib/db";
import {
  canOpen,
  inWorkspace,
  projectIds,
  type Workspace,
} from "@/lib/workspaces";

/**
 * Read helpers for the generator. Lists show one workspace; a single item
 * opens for anyone who may open its project.
 */

/** A run older than this outlived the route's 300 s limit and was killed. */
const STALE_AFTER_MS = 6 * 60 * 1000;

type Status = (typeof schema.generationVersion.$inferSelect)["status"];

export function settle<
  T extends { status: Status; createdAt: Date; error: string | null },
>(row: T): T {
  if (row.status !== "running") return row;
  if (Date.now() - row.createdAt.getTime() < STALE_AFTER_MS) return row;
  return { ...row, status: "failed", error: "This run timed out. Try again." };
}

export function listRecentGenerations(workspace: Workspace, limit = 8) {
  return listGenerations(inWorkspace(workspace), limit);
}

export function listProjectGenerations(projectId: string, userId: string) {
  return listGenerations(
    and(eq(schema.project.id, projectId), canOpen(userId)),
    50,
  );
}

async function listGenerations(
  projects: ReturnType<typeof and>,
  limit: number,
) {
  const rows = await db.query.generation.findMany({
    where: inArray(schema.generation.projectId, projectIds(projects)),
    orderBy: desc(schema.generation.updatedAt),
    limit,
    columns: { id: true, title: true, updatedAt: true },
    with: {
      project: { columns: { name: true } },
      user: { columns: { name: true, email: true } },
      versions: { columns: { number: true } },
    },
  });
  return rows.map(({ versions, ...row }) => ({
    ...row,
    versions: versions.length,
  }));
}

export async function getGeneration(id: string, userId: string) {
  const row = await db.query.generation.findFirst({
    where: and(
      eq(schema.generation.id, id),
      inArray(schema.generation.projectId, projectIds(canOpen(userId))),
    ),
    with: {
      project: { columns: { id: true, name: true, organizationId: true } },
      versions: {
        orderBy: asc(schema.generationVersion.number),
        with: { user: { columns: { name: true, email: true } } },
      },
    },
  });
  return row && { ...row, versions: row.versions.map(settle) };
}

export type GenerationDetail = NonNullable<
  Awaited<ReturnType<typeof getGeneration>>
>;
