import "server-only";

import { and, asc, countDistinct, desc, eq } from "drizzle-orm";

import { db, schema } from "@/lib/db";

/** Read helpers for the critic. Every query is scoped to the owner. */

/** A run older than this outlived the route's 300 s limit and was killed. */
const STALE_AFTER_MS = 6 * 60 * 1000;

function settle<
  T extends {
    status: "running" | "done" | "failed";
    createdAt: Date;
    error: string | null;
  },
>(row: T): T {
  if (row.status !== "running") return row;
  if (Date.now() - row.createdAt.getTime() < STALE_AFTER_MS) return row;
  return {
    ...row,
    status: "failed",
    error: "This critique timed out. Try again.",
  };
}

export async function listProjects(userId: string) {
  return db
    .select({
      id: schema.project.id,
      name: schema.project.name,
      updatedAt: schema.project.updatedAt,
      critiques: countDistinct(schema.critique.id),
      generations: countDistinct(schema.generation.id),
    })
    .from(schema.project)
    .leftJoin(schema.critique, eq(schema.critique.projectId, schema.project.id))
    .leftJoin(
      schema.generation,
      eq(schema.generation.projectId, schema.project.id),
    )
    .where(eq(schema.project.userId, userId))
    .groupBy(schema.project.id)
    .orderBy(desc(schema.project.updatedAt));
}

export async function getProject(id: string, userId: string) {
  const project = await db.query.project.findFirst({
    where: and(eq(schema.project.id, id), eq(schema.project.userId, userId)),
    with: {
      critiques: {
        orderBy: desc(schema.critique.createdAt),
        columns: { issues: false },
      },
    },
  });
  return project && { ...project, critiques: project.critiques.map(settle) };
}

export async function listRecentCritiques(userId: string, limit = 8) {
  const rows = await db.query.critique.findMany({
    where: eq(schema.critique.userId, userId),
    orderBy: desc(schema.critique.createdAt),
    limit,
    columns: { issues: false },
    with: { project: { columns: { id: true, name: true } } },
  });
  return rows.map(settle);
}

export async function getCritique(id: string, userId: string) {
  const row = await db.query.critique.findFirst({
    where: and(eq(schema.critique.id, id), eq(schema.critique.userId, userId)),
    with: {
      project: { columns: { id: true, name: true } },
      images: { orderBy: asc(schema.critiqueImage.position) },
    },
  });
  return row && settle(row);
}

export async function getImageForUser(id: string, userId: string) {
  const [row] = await db
    .select({
      blobPathname: schema.critiqueImage.blobPathname,
      contentType: schema.critiqueImage.contentType,
    })
    .from(schema.critiqueImage)
    .innerJoin(
      schema.critique,
      eq(schema.critique.id, schema.critiqueImage.critiqueId),
    )
    .where(
      and(eq(schema.critiqueImage.id, id), eq(schema.critique.userId, userId)),
    )
    .limit(1);
  return row;
}
