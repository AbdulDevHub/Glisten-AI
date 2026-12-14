import "server-only";

import { eq } from "drizzle-orm";

import { AiError } from "@/lib/ai/errors";
import { aiModel } from "@/lib/ai/models";
import { CaptureError, captureUrl } from "@/lib/critic/capture";
import { reviewImages } from "@/lib/critic/review";
import { storeImage } from "@/lib/critic/storage";
import type { CapturedImage } from "@/lib/critic/types";
import { db, schema } from "@/lib/db";
import { resolveProject } from "@/lib/projects";

export type CritiqueInput = {
  userId: string;
  projectId?: string;
  projectName?: string;
  maxQuality: boolean;
} & (
  { source: "upload"; image: CapturedImage } | { source: "url"; url: string }
);

/**
 * Runs one critique end to end: project → critique row (running) → capture
 * → store images → Claude → done/failed. Returns the critique id; failures
 * are saved on the row so the result page can show them.
 */
export async function runCritique(input: CritiqueInput) {
  const projectId = await resolveProject({
    userId: input.userId,
    projectId: input.projectId,
    projectName: input.projectName,
    fallbackName:
      input.source === "url" ? new URL(input.url).hostname : "Untitled design",
  });
  const model = aiModel(input.maxQuality);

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
    const known = error instanceof CaptureError || error instanceof AiError;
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
