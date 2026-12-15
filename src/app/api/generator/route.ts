import { NextResponse, type NextRequest } from "next/server";

import { canUseTools } from "@/lib/ai/access";
import { auth } from "@/lib/auth";
import { BOT_MESSAGE, isBot } from "@/lib/bots";
import { blobConfigured } from "@/lib/critic/storage";
import { readUpload, UploadError } from "@/lib/critic/upload";
import { MAX_PROMPT } from "@/lib/generator/limits";
import { createGeneration, createVersion } from "@/lib/generator/run";
import { InputError } from "@/lib/errors";

function fail(status: number, error: string) {
  return NextResponse.json({ error }, { status });
}

/**
 * Queues a version and returns where to run it. With `generationId` it adds a
 * version to that chat; without, it starts a new one. No AI call happens here.
 */
export async function POST(request: NextRequest) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return fail(401, "Sign in to use the generator.");
  if (!canUseTools(session.user.email)) {
    return fail(403, "The generator isn't open yet.");
  }
  if (await isBot()) return fail(403, BOT_MESSAGE);

  const form = await request.formData().catch(() => null);
  if (!form) return fail(400, "The request couldn't be read.");
  const text = (key: string) => {
    const value = form.get(key);
    return typeof value === "string" ? value.trim() : "";
  };

  const userId = session.user.id;
  const prompt = text("prompt");
  const maxQuality = text("maxQuality") === "true";
  if (!prompt) return fail(400, "Describe what you want first.");
  if (prompt.length > MAX_PROMPT) {
    return fail(400, `Keep the request under ${MAX_PROMPT} characters.`);
  }

  try {
    const generationId = text("generationId");
    if (generationId) {
      const base = text("baseNumber");
      const number = await createVersion({
        userId,
        generationId,
        prompt,
        baseNumber: base ? Number(base) : null,
        maxQuality,
      });
      return NextResponse.json({ generationId, number });
    }

    const reference = await readUpload(form);
    if (reference && !blobConfigured()) {
      return fail(
        503,
        "Image storage isn't connected yet (BLOB_READ_WRITE_TOKEN).",
      );
    }
    const id = await createGeneration({
      userId,
      prompt,
      maxQuality,
      reference,
      teamId: text("teamId") || undefined,
      projectId: text("projectId") || undefined,
      projectName: text("projectName") || undefined,
      critiqueId: text("critiqueId") || undefined,
    });
    return NextResponse.json({ generationId: id, number: 1 });
  } catch (error) {
    if (error instanceof UploadError) return fail(error.status, error.message);
    if (error instanceof InputError) return fail(error.status, error.message);
    console.error("[generator] request failed:", error);
    return fail(500, "Something went wrong on our side. Try again.");
  }
}
