import { NextResponse, type NextRequest } from "next/server";

import { auth } from "@/lib/auth";
import { canUseHostedCritic } from "@/lib/critic/access";
import { assertPublicUrl, CaptureError } from "@/lib/critic/capture";
import { InputError, runCritique } from "@/lib/critic/run";
import { blobConfigured } from "@/lib/critic/storage";
import type { CapturedImage } from "@/lib/critic/types";

// URL capture + a vision call can take a while.
export const maxDuration = 300;

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
// Base64 adds a third; Claude caps images at 5 MB.
const MAX_IMAGE_BYTES = 3.6 * 1024 * 1024;
const MAX_DIMENSION = 8000;

function fail(status: number, error: string) {
  return NextResponse.json({ error }, { status });
}

/** Starts a critique from an uploaded image or a URL; returns its id. */
export async function POST(request: NextRequest) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return fail(401, "Sign in to run a critique.");
  if (!canUseHostedCritic(session.user.email)) {
    return fail(403, "Hosted critiques aren't open yet.");
  }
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
  const base = {
    userId: session.user.id,
    projectId: text("projectId") || undefined,
    projectName: text("projectName") || undefined,
    maxQuality: text("maxQuality") === "true",
  };

  try {
    const url = text("url");
    if (url) {
      await assertPublicUrl(url);
      const critiqueId = await runCritique({ ...base, source: "url", url });
      return NextResponse.json({ critiqueId });
    }

    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return fail(400, "Add a screenshot or a URL.");
    }
    const contentType = IMAGE_TYPES.find((type) => type === file.type);
    if (!contentType) return fail(400, "Use a PNG, JPEG or WebP image.");
    if (file.size > MAX_IMAGE_BYTES)
      return fail(413, "That image is too large.");

    const width = Number(text("width"));
    const height = Number(text("height"));
    if (
      !Number.isInteger(width) ||
      !Number.isInteger(height) ||
      width < 1 ||
      height < 1 ||
      width > MAX_DIMENSION ||
      height > MAX_DIMENSION
    ) {
      return fail(400, "The image size is missing or too large.");
    }

    const image: CapturedImage = {
      viewport: "upload",
      data: Buffer.from(await file.arrayBuffer()),
      contentType,
      width,
      height,
    };
    const critiqueId = await runCritique({ ...base, source: "upload", image });
    return NextResponse.json({ critiqueId });
  } catch (error) {
    if (error instanceof CaptureError || error instanceof InputError) {
      return fail(400, error.message);
    }
    console.error("[critic] request failed:", error);
    return fail(500, "Something went wrong on our side. Try again.");
  }
}
