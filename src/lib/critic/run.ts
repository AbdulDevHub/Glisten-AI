import "server-only";

import { and, eq } from "drizzle-orm";

import { CaptureError, captureUrl } from "@/lib/critic/capture";
import { CRITIC_MODELS, ReviewError, reviewImages } from "@/lib/critic/review";
import { storeImage } from "@/lib/critic/storage";
import type { CapturedImage } from "@/lib/critic/types";
import { db, schema } from "@/lib/db";

export type CritiqueInput = {
  userId: string;
  projectId?: string;
  projectName?: string;
  maxQuality: boolean;
} & (
  { source: "upload"; image: CapturedImage } | { source: "url"; url: string }
);

export class InputError extends Error {}

/**
 * Runs one critique end to end: project → critique row (running) → capture
 * → store images → Claude → done/failed. Returns the critique id; failures
 * are saved on the row so the result page can show them.
 */
export async function runCritique(input: CritiqueInput) {
  const projectId = await resolveProject(input);
  const model = input.maxQuality ? CRITIC_MODELS.max : CRITIC_MODELS.standard;

  const critiqueId = crypto.randomUUID();
  await db.insert(schema.critique).values({
    id: critiqueId,
    projectId,
    userId: input.userId,
    source: input.source,
    sourceUrl: input.source === "url" ? input.url : null,
    model,
  });
  await db
    .update(schema.project)
    .set({ updatedAt: new Date() })
    .where(eq(schema.project.id, projectId));

  try {
    const images =
      input.source === "url" ? await captureUrl(input.url) : [input.image];

    await Promise.all(
      images.map(async (image, position) => {
        const extension = image.contentType.split("/")[1];
        const blobPathname = await storeImage(
          `critiques/${input.userId}/${critiqueId}/${image.viewport}.${extension}`,
          image.data,
          image.contentType,
        );
        await db.insert(schema.critiqueImage).values({
          id: crypto.randomUUID(),
          critiqueId,
          viewport: image.viewport,
          blobPathname,
          contentType: image.contentType,
          width: image.width,
          height: image.height,
          position,
        });
      }),
    );

    const { output, model: servedBy } = await reviewImages(images, {
      maxQuality: input.maxQuality,
      pageUrl: input.source === "url" ? input.url : undefined,
    });

    await db
      .update(schema.critique)
      .set({
        status: "done",
        model: servedBy,
        score: output.score,
        summary: output.summary,
        issues: output.issues,
      })
      .where(eq(schema.critique.id, critiqueId));
  } catch (error) {
    const known = error instanceof CaptureError || error instanceof ReviewError;
    if (!known) console.error("[critic] run failed:", error);
    await db
      .update(schema.critique)
      .set({
        status: "failed",
        error: known
          ? error.message
          : "Something went wrong on our side. Try again.",
      })
      .where(eq(schema.critique.id, critiqueId));
  }

  return critiqueId;
}

async function resolveProject(input: CritiqueInput) {
  if (input.projectId) {
    const existing = await db.query.project.findFirst({
      where: and(
        eq(schema.project.id, input.projectId),
        eq(schema.project.userId, input.userId),
      ),
      columns: { id: true },
    });
    if (!existing) throw new InputError("That project doesn't exist.");
    return existing.id;
  }

  const name =
    input.projectName?.trim().slice(0, 80) ||
    (input.source === "url" ? new URL(input.url).hostname : "Untitled design");
  const id = crypto.randomUUID();
  await db.insert(schema.project).values({ id, userId: input.userId, name });
  return id;
}
