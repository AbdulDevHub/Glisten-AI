import "server-only";

import { and, eq, type SQL } from "drizzle-orm";

import { AiError } from "@/lib/ai/errors";
import { MODELS } from "@/lib/ai/models";
import { resolveRunner, type Runner } from "@/lib/ai/runner";
import { streamText, type AiPart, type ImageType } from "@/lib/ai/stream";
import type { Tx } from "@/lib/billing/account";
import {
  dropHold,
  holdCredits,
  settleUsage,
  takeHold,
  type TokenCount,
} from "@/lib/billing/credits";
import { IMAGES } from "@/lib/billing/limits";
import { getCritique } from "@/lib/critic/queries";
import { deleteImages, readImage, storeImage } from "@/lib/critic/storage";
import type { CapturedImage } from "@/lib/critic/types";
import { db, schema } from "@/lib/db";
import { firstParts, SYSTEM_PROMPT, tweakParts } from "@/lib/generator/prompt";
import { getGeneration, type GenerationDetail } from "@/lib/generator/queries";
import { hasComponent, parseReply } from "@/lib/generator/reply";
import { InputError } from "@/lib/errors";
import { resolveProject } from "@/lib/projects";
import {
  findWorkspace,
  workspaceForRun,
  type Workspace,
} from "@/lib/workspaces";

/** Ends before the route's 300 s limit, so the version is always closed. */
const RUN_TIMEOUT_MS = 270_000;

/** How often a run checks whether someone pressed Stop. */
const STOP_CHECK_MS = 2000;

type Version = GenerationDetail["versions"][number];

/**
 * A queued version's model only records the requested quality. Starting it
 * (claimVersion) replaces that with the model that really runs.
 */
const requestedModel = (maxQuality: boolean) =>
  maxQuality ? MODELS.max : MODELS.standard;

/**
 * Saves a new generation with version 1 queued; runVersion then builds it. Its
 * credits are held first, so the limits also cover the image stored here.
 */
export async function createGeneration(input: {
  userId: string;
  /** The team it was started in, for a new project. */
  teamId?: string;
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
  const chosen = critique?.project.id ?? input.projectId;
  const workspace = await workspaceForRun(input.userId, {
    projectId: chosen,
    teamId: input.teamId,
  });
  const versionId = crypto.randomUUID();
  await holdCredits({
    workspace,
    action: "generate",
    runId: versionId,
    maxQuality: input.maxQuality,
    images: input.reference ? IMAGES.upload : IMAGES.none,
    ...(await resolveRunner(workspace, input.maxQuality)),
  });
  let referencePathname: string | null = null;
  try {
    const title = makeTitle(
      critique ? `Fix: ${critique.project.name}` : input.prompt,
    );
    const projectId = await resolveProject(workspace, {
      projectId: chosen,
      projectName: input.projectName,
      fallbackName: title,
    });

    const id = crypto.randomUUID();
    if (input.reference) {
      const { data, contentType } = input.reference;
      referencePathname = await storeImage(
        `generations/${input.userId}/${id}/reference.${contentType.split("/")[1]}`,
        data,
        contentType,
      );
    }

    await db.transaction(async (tx) => {
      await tx.insert(schema.generation).values({
        id,
        projectId,
        userId: input.userId,
        critiqueId: critique?.id,
        title,
      });
      await tx.insert(schema.generationVersion).values({
        id: versionId,
        generationId: id,
        userId: input.userId,
        number: 1,
        prompt: input.prompt,
        status: "queued",
        model: requestedModel(input.maxQuality),
        referencePathname,
      });
      await tx
        .update(schema.project)
        .set({ updatedAt: new Date() })
        .where(eq(schema.project.id, projectId));
    });
    return id;
  } catch (error) {
    await dropHold(versionId);
    if (referencePathname) await deleteImages([referencePathname]);
    throw error;
  }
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
  const workspace = await workspaceOf(generation, input.userId);

  // A version whose start failed is still queued; this one replaces it.
  const replaced = await stopQueued(
    db,
    eq(schema.generationVersion.generationId, generation.id),
  );
  for (const id of replaced) await dropHold(id);

  const versionId = crypto.randomUUID();
  await holdCredits({
    workspace,
    action: input.baseNumber === null ? "generate" : "tweak",
    runId: versionId,
    maxQuality: input.maxQuality,
    images: IMAGES.none,
    ...(await resolveRunner(workspace, input.maxQuality)),
  });

  const number = (versions.at(-1)?.number ?? 0) + 1;
  const now = new Date();
  // The unique index on (generation, number) rejects a simultaneous request.
  const [created] = await db
    .insert(schema.generationVersion)
    .values({
      id: versionId,
      generationId: generation.id,
      userId: input.userId,
      number,
      baseNumber: input.baseNumber,
      prompt: input.prompt,
      status: "queued",
      model: requestedModel(input.maxQuality),
      // A retry from scratch keeps the first request's reference image.
      referencePathname:
        input.baseNumber === null ? versions[0]?.referencePathname : null,
    })
    .onConflictDoNothing()
    .returning({ number: schema.generationVersion.number })
    .catch(async (error: unknown) => {
      await dropHold(versionId);
      throw error;
    });
  if (!created) {
    await dropHold(versionId);
    throw busy();
  }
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

/**
 * Stops versions that haven't started, so nothing can start them any more, and
 * returns their IDs. Call dropHold for each, after any transaction has ended.
 */
export async function stopQueued(connection: Tx | typeof db, versions: SQL) {
  const stopped = await connection
    .update(schema.generationVersion)
    .set({ status: "stopped" })
    .where(and(versions, eq(schema.generationVersion.status, "queued")))
    .returning({ id: schema.generationVersion.id });
  return stopped.map(({ id }) => id);
}

/**
 * Stops a version for the person who asked for it, and returns the status it
 * has now ("done" when it finished first). The run may be on another server, so
 * the row carries the message: runVersion sees it, ends and settles the credits.
 */
export async function stopVersion(
  generationId: string,
  number: number,
  userId: string,
) {
  const generation = await getGeneration(generationId, userId);
  const version = generation?.versions.find((v) => v.number === number);
  if (!version) throw new InputError("That version doesn't exist.", 404);
  if (version.userId !== userId) {
    throw new InputError("Only whoever asked for this can stop it.", 403);
  }
  const here = eq(schema.generationVersion.id, version.id);
  // Queued first: one that starts in between is caught by the second update.
  for (const id of await stopQueued(db, here)) await dropHold(id);
  await db
    .update(schema.generationVersion)
    .set({ status: "stopped" })
    .where(and(here, eq(schema.generationVersion.status, "running")));
  const now = await db.query.generationVersion.findFirst({
    where: here,
    columns: { status: true },
  });
  return now?.status ?? "stopped";
}

/** The workspace a generation is in, which pays for its next version. */
async function workspaceOf(
  { project }: GenerationDetail,
  userId: string,
): Promise<Workspace> {
  const workspace = await findWorkspace(userId, project.organizationId);
  if (!workspace) throw new InputError("You're no longer in that team.", 403);
  return workspace;
}

function busy() {
  return new InputError("Wait for the current version to finish first.", 409);
}

/**
 * Takes a queued version, once (a second request for it gets null), with the
 * credits held for it. If it can't run any more, it fails with an InputError.
 * Only the person who asked for a version can start it, so a teammate opening
 * the page never runs it on their own key.
 */
export async function claimVersion(
  generationId: string,
  number: number,
  userId: string,
) {
  const generation = await getGeneration(generationId, userId);
  const version = generation?.versions.find((v) => v.number === number);
  if (!generation || !version) return null;
  if (version.userId !== userId) return null;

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
  if (!claimed) return null;

  try {
    const maxQuality = version.model === requestedModel(true);
    const workspace = await workspaceOf(generation, userId);
    const runner = await resolveRunner(workspace, maxQuality);
    await db
      .update(schema.generationVersion)
      .set({ model: runner.model })
      .where(eq(schema.generationVersion.id, version.id));
    const usageId =
      (await takeHold(version.id, runner.source)) ??
      (await holdCredits({
        workspace,
        action: version.baseNumber === null ? "generate" : "tweak",
        runId: version.id,
        maxQuality,
        images: IMAGES.none,
        source: runner.source,
        model: runner.model,
      }));
    return { generation, version, userId, runner, usageId };
  } catch (error) {
    await dropHold(version.id);
    await db
      .update(schema.generationVersion)
      .set({
        status: "failed",
        error:
          error instanceof InputError
            ? error.message
            : "Something went wrong on our side. Try again.",
      })
      .where(
        and(
          eq(schema.generationVersion.id, version.id),
          eq(schema.generationVersion.status, "running"),
        ),
      );
    throw error;
  }
}

export type RunEvent =
  | { type: "delta"; text: string }
  | { type: "done"; note: string; code: string }
  | { type: "error"; message: string }
  | { type: "stopped" };

/**
 * Builds a claimed version, streaming its text and saving how it ended. It's
 * charged when it finishes, or when it's stopped after code has appeared. It
 * ends early only when the row stops being "running" (see stopVersion).
 */
export async function* runVersion({
  generation,
  version,
  userId,
  runner,
  usageId,
}: {
  generation: GenerationDetail;
  version: Version;
  userId: string;
  runner: Runner;
  usageId: string;
}): AsyncGenerator<RunEvent> {
  const running = and(
    eq(schema.generationVersion.id, version.id),
    eq(schema.generationVersion.status, "running"),
  );
  // Only while it's running, so an ending never replaces a Stop.
  const save = (
    values: Partial<typeof schema.generationVersion.$inferInsert>,
  ) =>
    db
      .update(schema.generationVersion)
      .set(values)
      .where(running)
      .returning({ id: schema.generationVersion.id });

  const stop = new AbortController();
  const stopped = stop.signal;
  const watch = setInterval(() => {
    db.query.generationVersion
      .findFirst({ where: running, columns: { id: true } })
      .then((row) => {
        if (!row) stop.abort();
      })
      // The next check tries again.
      .catch(() => {});
  }, STOP_CHECK_MS);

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
  let tokens: TokenCount | undefined;
  try {
    const parts = await buildParts(generation, version, userId);
    stopped.throwIfAborted();
    for await (const text of streamText({
      runner,
      system: SYSTEM_PROMPT,
      parts,
      signal: AbortSignal.any([stopped, timeout]),
      onTokens: (count) => (tokens = count),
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
    const [saved] = await save({ status: "done", reply: note, code });
    if (!saved) {
      stop.abort();
      stopped.throwIfAborted();
    }
    await settleUsage(usageId, "kept", { tokens });
    yield { type: "done", note, code };
  } catch (error) {
    if (stopped.aborted) {
      const charged = parseReply(reply).code !== "";
      await settleUsage(usageId, charged ? "kept" : "refunded", { tokens });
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
    await settleUsage(usageId, "refunded", { tokens });
    yield { type: "error", message };
  } finally {
    clearInterval(watch);
  }
}

async function buildParts(
  generation: GenerationDetail,
  version: Version,
  userId: string,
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
    ? await getCritique(generation.critiqueId, userId)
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
