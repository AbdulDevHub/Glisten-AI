import "server-only";

import { MAX_IMAGE_BYTES } from "@/lib/billing/limits";
import { readImageInfo } from "@/lib/critic/image-info";
import type { CapturedImage } from "@/lib/critic/types";

const MAX_DIMENSION = 8000;

export class UploadError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}

/** Reads and checks `file` from a form; null when no file was sent. */
export async function readUpload(
  form: FormData,
): Promise<CapturedImage | null> {
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return null;

  if (file.size > MAX_IMAGE_BYTES) {
    throw new UploadError("That image is too large.", 413);
  }

  const data = Buffer.from(await file.arrayBuffer());
  const info = readImageInfo(data);
  if (!info) throw new UploadError("Use a PNG, JPEG or WebP image.");
  if (info.width > MAX_DIMENSION || info.height > MAX_DIMENSION) {
    throw new UploadError(
      `Use an image under ${MAX_DIMENSION} pixels wide and tall.`,
    );
  }
  return { viewport: "upload", data, ...info };
}
