import { NextResponse, type NextRequest } from "next/server";

import { auth } from "@/lib/auth";
import { BOT_MESSAGE, isBot } from "@/lib/bots";
import { canUseTools } from "@/lib/ai/access";
import { assertPublicUrl, CaptureError } from "@/lib/critic/capture";
import { runCritique } from "@/lib/critic/run";
import { blobConfigured } from "@/lib/critic/storage";
import { readUpload, UploadError } from "@/lib/critic/upload";
import { InputError } from "@/lib/errors";
import { workspaceForRun } from "@/lib/workspaces";

// URL capture + a vision call can take a while.
export const maxDuration = 300;

function fail(status: number, error: string) {
  return NextResponse.json({ error }, { status });
}

/** Starts a critique from an uploaded image or a URL; returns its id. */
export async function POST(request: NextRequest) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return fail(401, "Sign in to run a critique.");
  if (!canUseTools(session.user.email)) {
    return fail(403, "The critic isn't open yet.");
  }
  if (await isBot()) return fail(403, BOT_MESSAGE);
  if (!blobConfigured()) {
    return fail(
      503,
      "Image storage isn't connected yet (BLOB_READ_WRITE_TOKEN).",
    );
  }

  const form = await request.formData().catch(() => null);
  if (!form) return fail(400, "The request couldn't be read.");

  const text = (key: string) => {
    const value = form.get(key);
    return typeof value === "string" ? value.trim() : "";
  };
  const projectId = text("projectId") || undefined;

  try {
    const base = {
      workspace: await workspaceForRun(session.user.id, {
        projectId,
        teamId: text("teamId") || undefined,
      }),
      projectId,
      projectName: text("projectName") || undefined,
      maxQuality: text("maxQuality") === "true",
    };
    const url = text("url");
    if (url) {
      await assertPublicUrl(url);
      const critiqueId = await runCritique({ ...base, source: "url", url });
      return NextResponse.json({ critiqueId });
    }

    const image = await readUpload(form);
    if (!image) return fail(400, "Add a screenshot or a URL.");
    const critiqueId = await runCritique({ ...base, source: "upload", image });
    return NextResponse.json({ critiqueId });
  } catch (error) {
    if (error instanceof UploadError) return fail(error.status, error.message);
    if (error instanceof InputError) return fail(error.status, error.message);
    if (error instanceof CaptureError) return fail(400, error.message);
    console.error("[critic] request failed:", error);
    return fail(500, "Something went wrong on our side. Try again.");
  }
}
