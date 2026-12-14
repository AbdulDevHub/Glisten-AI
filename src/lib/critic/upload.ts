import "server-only";

import type { CapturedImage } from "@/lib/critic/types";

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
// Base64 adds a third; Claude caps images at 5 MB.
const MAX_IMAGE_BYTES = 3.6 * 1024 * 1024;
const MAX_DIMENSION = 8000;

export class UploadError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}

/** Reads `file`, `width` and `height` from a form; null when no file was sent. */
export async function readUpload(
  form: FormData,
): Promise<CapturedImage | null> {
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return null;

  const contentType = IMAGE_TYPES.find((type) => type === file.type);
  if (!contentType) throw new UploadError("Use a PNG, JPEG or WebP image.");
  if (file.size > MAX_IMAGE_BYTES) {
    throw new UploadError("That image is too large.", 413);
  }

  const width = Number(form.get("width"));
  const height = Number(form.get("height"));
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width < 1 ||
    height < 1 ||
    width > MAX_DIMENSION ||
    height > MAX_DIMENSION
  ) {
    throw new UploadError("The image size is missing or too large.");
  }

  return {
    viewport: "upload",
    data: Buffer.from(await file.arrayBuffer()),
    contentType,
    width,
    height,
  };
}
