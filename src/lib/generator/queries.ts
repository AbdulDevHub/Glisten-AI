import "server-only";

import { and, asc, desc, eq } from "drizzle-orm";

import { db, schema } from "@/lib/db";

/** Read helpers for the generator. Every query is scoped to the owner. */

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

export async function listGenerations(
  userId: string,
  { projectId, limit = 8 }: { projectId?: string; limit?: number } = {},
) {
  const rows = await db.query.generation.findMany({
    where: and(
      eq(schema.generation.userId, userId),
      projectId ? eq(schema.generation.projectId, projectId) : undefined,
    ),
    orderBy: desc(schema.generation.updatedAt),
    limit,
    columns: { id: true, title: true, updatedAt: true },
    with: {
      project: { columns: { name: true } },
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
      eq(schema.generation.userId, userId),
    ),
    with: {
      project: { columns: { id: true, name: true } },
      versions: { orderBy: asc(schema.generationVersion.number) },
    },
  });
  return row && { ...row, versions: row.versions.map(settle) };
}

export type GenerationDetail = NonNullable<
  Awaited<ReturnType<typeof getGeneration>>
>;
