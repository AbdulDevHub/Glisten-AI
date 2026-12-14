import "server-only";

import { eq } from "drizzle-orm";

import { AiError } from "@/lib/ai/errors";
import { resolveRunner, type Runner } from "@/lib/ai/runner";
import {
  holdCredits,
  settleUsage,
  type TokenCount,
} from "@/lib/billing/credits";
import { IMAGES } from "@/lib/billing/limits";
import { CaptureError, captureUrl } from "@/lib/critic/capture";
import { reviewImages } from "@/lib/critic/review";
import { deleteImages, storeImage } from "@/lib/critic/storage";
import type { CapturedImage } from "@/lib/critic/types";
import { db, schema } from "@/lib/db";
import { resolveProject } from "@/lib/projects";
import type { Workspace } from "@/lib/workspaces";

export type CritiqueInput = {
  workspace: Workspace;
  projectId?: string;
  projectName?: string;
  maxQuality: boolean;
} & (
  { source: "upload"; image: CapturedImage } | { source: "url"; url: string }
);

type Review = { model: string; tokens?: TokenCount };

/**
 * Runs one critique and returns its id. Credits are taken first (an InputError
 * means none were) and given back unless the critique finishes.
 */
export async function runCritique(input: CritiqueInput) {
  const critiqueId = crypto.randomUUID();
  const runner = await resolveRunner(input.workspace, input.maxQuality);
  const usageId = await holdCredits({
    workspace: input.workspace,
    action: "critique",
    runId: critiqueId,
    maxQuality: input.maxQuality,
    source: runner.source,
    model: runner.model,
    images: input.source === "url" ? IMAGES.website : IMAGES.upload,
  });
  let review: Review | undefined;
  try {
    review = await critique(critiqueId, input, runner);
  } finally {
    await settleUsage(usageId, review ? "kept" : "refunded", review);
  }
  return critiqueId;
}

/**
 * Project → critique row (running) → capture → store images → AI → done or
 * failed. Failures are saved on the row so the result page can show them, and
 * return undefined.
 */
async function critique(
  critiqueId: string,
  input: CritiqueInput,
  runner: Runner,
): Promise<Review | undefined> {
  const { userId } = input.workspace;
  const projectId = await resolveProject(input.workspace, {
    projectId: input.projectId,
    projectName: input.projectName,
    fallbackName:
      input.source === "url" ? new URL(input.url).hostname : "Untitled design",
  });

  await db.insert(schema.critique).values({
    id: critiqueId,
    projectId,
    userId,
    source: input.source,
    sourceUrl: input.source === "url" ? input.url : null,
    model: runner.model,
  });
  await db
    .update(schema.project)
    .set({ updatedAt: new Date() })
    .where(eq(schema.project.id, projectId));

  const stored: string[] = [];
  try {
    const images =
      input.source === "url" ? await captureUrl(input.url) : [input.image];

    // Settled, not all: a failure must not leave the other upload behind.
    const saves = await Promise.allSettled(
      images.map(async (image, position) => {
        const extension = image.contentType.split("/")[1];
        const blobPathname = await storeImage(
          `critiques/${userId}/${critiqueId}/${image.viewport}.${extension}`,
          image.data,
          image.contentType,
        );
        stored.push(blobPathname);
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
    for (const save of saves) if (save.status === "rejected") throw save.reason;

    const { output, model, tokens } = await reviewImages(images, {
      runner,
      pageUrl: input.source === "url" ? input.url : undefined,
    });

    await db
      .update(schema.critique)
      .set({
        status: "done",
        model,
        score: output.score,
        summary: output.summary,
        issues: output.issues,
      })
      .where(eq(schema.critique.id, critiqueId));
    return { model, tokens };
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
    // A failed critique shows no images, so don't keep them.
    await deleteImages(stored)
      .then(() =>
        db
          .delete(schema.critiqueImage)
          .where(eq(schema.critiqueImage.critiqueId, critiqueId)),
      )
      .catch((error: unknown) =>
        console.error("[critic] couldn't delete a failed run's images:", error),
      );
  }
}
