import "server-only";

import { and, eq } from "drizzle-orm";

import { AiError } from "@/lib/ai/errors";
import { aiModel } from "@/lib/ai/models";
import { streamText, type AiPart, type ImageType } from "@/lib/ai/stream";
import { getCritique } from "@/lib/critic/queries";
import { readImage, storeImage } from "@/lib/critic/storage";
import type { CapturedImage } from "@/lib/critic/types";
import { db, schema } from "@/lib/db";
import { firstParts, SYSTEM_PROMPT, tweakParts } from "@/lib/generator/prompt";
import { getGeneration, type GenerationDetail } from "@/lib/generator/queries";
import { hasComponent, parseReply } from "@/lib/generator/reply";
import { InputError, resolveProject } from "@/lib/projects";

/** Ends before the route's 300 s limit, so the version is always closed. */
const RUN_TIMEOUT_MS = 270_000;

type Version = GenerationDetail["versions"][number];

/** Saves a new generation with version 1 queued; runVersion then builds it. */
export async function createGeneration(input: {
  userId: string;
  prompt: string;
  maxQuality: boolean;
  projectId?: string;
  projectName?: string;
  critiqueId?: string;
  reference?: CapturedImage | null;
}) {
  const critique = input.critiqueId
    ? await getCritique(input.critiqueId, input.userId)
    : undefined;
  if (input.critiqueId && critique?.status !== "done") {
    throw new InputError("That critique doesn't exist or isn't finished.");
  }

  const title = makeTitle(
    critique ? `Fix: ${critique.project.name}` : input.prompt,
  );
  const projectId = await resolveProject({
    userId: input.userId,
    projectId: critique?.project.id ?? input.projectId,
    projectName: input.projectName,
    fallbackName: title,
  });

  const id = crypto.randomUUID();
  const referencePathname = input.reference
    ? await storeImage(
        `generations/${input.userId}/${id}/reference.${input.reference.contentType.split("/")[1]}`,
        input.reference.data,
        input.reference.contentType,
      )
    : null;

  await db.transaction(async (tx) => {
    await tx.insert(schema.generation).values({
      id,
      projectId,
      userId: input.userId,
      critiqueId: critique?.id,
      title,
    });
    await tx.insert(schema.generationVersion).values({
      id: crypto.randomUUID(),
      generationId: id,
      number: 1,
      prompt: input.prompt,
      status: "queued",
      model: aiModel(input.maxQuality),
      referencePathname,
    });
    await tx
      .update(schema.project)
      .set({ updatedAt: new Date() })
      .where(eq(schema.project.id, projectId));
  });
  return id;
}

/** Queues a new version that changes `baseNumber` (or retries version 1). */
export async function createVersion(input: {
  userId: string;
  generationId: string;
  prompt: string;
  baseNumber: number | null;
  maxQuality: boolean;
}) {
  const generation = await getGeneration(input.generationId, input.userId);
  if (!generation) throw new InputError("That generation doesn't exist.");
  const { versions } = generation;

  if (versions.some(({ status }) => status === "running")) throw busy();
  if (input.baseNumber !== null) {
    const base = versions.find(({ number }) => number === input.baseNumber);
    if (!base?.code)
      throw new InputError("That version has no code to change.");
  }

  // A version whose start failed is still queued; this one replaces it.
  await db
    .update(schema.generationVersion)
    .set({ status: "stopped" })
    .where(
      and(
        eq(schema.generationVersion.generationId, generation.id),
        eq(schema.generationVersion.status, "queued"),
      ),
    );

  const number = (versions.at(-1)?.number ?? 0) + 1;
  const now = new Date();
  // The unique index on (generation, number) rejects a simultaneous request.
  const [created] = await db
    .insert(schema.generationVersion)
    .values({
      id: crypto.randomUUID(),
      generationId: generation.id,
      number,
      baseNumber: input.baseNumber,
      prompt: input.prompt,
      status: "queued",
      model: aiModel(input.maxQuality),
      // A retry from scratch keeps the first request's reference image.
      referencePathname:
        input.baseNumber === null ? versions[0]?.referencePathname : null,
    })
    .onConflictDoNothing()
    .returning({ number: schema.generationVersion.number });
  if (!created) throw busy();
  await db
    .update(schema.generation)
    .set({ updatedAt: now })
    .where(eq(schema.generation.id, generation.id));
  await db
    .update(schema.project)
    .set({ updatedAt: now })
    .where(eq(schema.project.id, generation.projectId));
  return created.number;
}

function busy() {
  return new InputError("Wait for the current version to finish first.", 409);
}

/** Takes a queued version, once: a second request for it gets null. */
export async function claimVersion(
  generationId: string,
  number: number,
  userId: string,
) {
  const generation = await getGeneration(generationId, userId);
  const version = generation?.versions.find((v) => v.number === number);
  if (!generation || !version) return null;

  const [claimed] = await db
    .update(schema.generationVersion)
    .set({ status: "running", createdAt: new Date() })
    .where(
      and(
        eq(schema.generationVersion.id, version.id),
        eq(schema.generationVersion.status, "queued"),
      ),
    )
    .returning({ id: schema.generationVersion.id });
  return claimed ? { generation, version } : null;
}

export type RunEvent =
  | { type: "delta"; text: string }
  | { type: "done"; note: string; code: string }
  | { type: "error"; message: string }
  | { type: "stopped" };

/** Builds a claimed version, streaming its text and saving how it ended. */
export async function* runVersion(
  { generation, version }: { generation: GenerationDetail; version: Version },
  stopped: AbortSignal,
): AsyncGenerator<RunEvent> {
  const save = (
    values: Partial<typeof schema.generationVersion.$inferInsert>,
  ) =>
    db
      .update(schema.generationVersion)
      .set(values)
      .where(eq(schema.generationVersion.id, version.id));

  const timeout = AbortSignal.timeout(RUN_TIMEOUT_MS);
  // The visitor still needs an answer when the database can't be reached; the
  // row then reads as timed out (see settle).
  const saveEnding = (
    values: Partial<typeof schema.generationVersion.$inferInsert>,
  ) =>
    save(values).catch((error: unknown) =>
      console.error("[generator] couldn't save the ending:", error),
    );
  let reply = "";
  try {
    const parts = await buildParts(generation, version);
    stopped.throwIfAborted();
    for await (const text of streamText({
      model: version.model,
      system: SYSTEM_PROMPT,
      parts,
      signal: AbortSignal.any([stopped, timeout]),
    })) {
      reply += text;
      yield { type: "delta", text };
    }
    stopped.throwIfAborted();

    const { note, code } = parseReply(reply);
    if (!hasComponent(code)) {
      throw new AiError(
        note
          ? `The AI answered without a component: ${note.slice(0, 300)}`
          : "The AI didn't return a component. Try again.",
      );
    }
    await save({ status: "done", reply: note, code });
    yield { type: "done", note, code };
  } catch (error) {
    if (stopped.aborted) {
      await saveEnding({ status: "stopped" });
      yield { type: "stopped" };
      return;
    }
    let message = "Something went wrong on our side. Try again.";
    if (timeout.aborted) {
      message = "This took too long and was cancelled. Try a smaller request.";
    } else if (error instanceof AiError) {
      message = error.message;
    } else {
      console.error("[generator] run failed:", error);
    }
    await saveEnding({ status: "failed", error: message });
    yield { type: "error", message };
  }
}

async function buildParts(
  generation: GenerationDetail,
  version: Version,
): Promise<AiPart[]> {
  const base = generation.versions.find(
    ({ number }) => number === version.baseNumber,
  );
  if (base?.code) {
    return tweakParts({
      prompt: version.prompt,
      code: base.code,
      earlier: requestsBehind(generation.versions, base),
    });
  }

  const critique = generation.critiqueId
    ? await getCritique(generation.critiqueId, generation.userId)
    : undefined;
  return firstParts({
    prompt: version.prompt,
    reference: version.referencePathname
      ? await loadImage(version.referencePathname)
      : undefined,
    critique: critique && {
      summary: critique.summary,
      issues: critique.issues ?? [],
      images: await Promise.all(
        critique.images.map(async ({ blobPathname, viewport }) => ({
          ...(await loadImage(blobPathname)),
          viewport,
        })),
      ),
    },
  });
}

/** The requests that led to a version, oldest first. */
function requestsBehind(versions: Version[], version: Version) {
  const prompts: string[] = [];
  let current: Version | undefined = version;
  while (current) {
    prompts.unshift(current.prompt);
    const { baseNumber } = current as Version;
    // A base is always older, so this can't loop.
    current = versions.find(
      ({ number }) => baseNumber !== null && number === baseNumber,
    );
  }
  return prompts;
}

async function loadImage(pathname: string) {
  const result = await readImage(pathname);
  if (!result || result.statusCode !== 200) {
    throw new AiError("The image for this request couldn't be loaded.");
  }
  return {
    data: Buffer.from(await new Response(result.stream).arrayBuffer()),
    contentType: result.blob.contentType as ImageType,
  };
}

function makeTitle(text: string) {
  const line = text.trim().replace(/\s+/g, " ");
  if (line.length <= 60) return line;
  return `${line.slice(0, 59).replace(/\s+\S*$/, "")}…`;
}
