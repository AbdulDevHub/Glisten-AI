import "server-only";

import { and, eq } from "drizzle-orm";

import { db, schema } from "@/lib/db";

/** Bad input whose message is safe to show the user. */
export class InputError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}

/** Returns the user's chosen project, or creates one with the given name. */
export async function resolveProject({
  userId,
  projectId,
  projectName,
  fallbackName,
}: {
  userId: string;
  projectId?: string;
  projectName?: string;
  fallbackName: string;
}) {
  if (projectId) {
    const existing = await db.query.project.findFirst({
      where: and(
        eq(schema.project.id, projectId),
        eq(schema.project.userId, userId),
      ),
      columns: { id: true },
    });
    if (!existing) throw new InputError("That project doesn't exist.");
    return existing.id;
  }

  const id = crypto.randomUUID();
  const name = projectName?.trim().slice(0, 80) || fallbackName;
  await db.insert(schema.project).values({ id, userId, name });
  return id;
}
