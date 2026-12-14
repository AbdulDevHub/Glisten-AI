import { MAX_IMAGE_BYTES } from "@/lib/billing/limits";

/** Browser-side image prep shared by the critic and generator forms. */
export type PreparedImage = {
  blob: Blob;
  width: number;
  height: number;
  preview: string;
};

export const ACCEPTED_IMAGES = ["image/png", "image/jpeg", "image/webp"];

export const MAX_IMAGE_EDGE = 2400;
/** Tried in order until the image fits. The last always does in practice. */
const STEPS = [
  { quality: 0.9, shrink: 1 },
  { quality: 0.75, shrink: 1 },
  { quality: 0.6, shrink: 0.75 },
  { quality: 0.5, shrink: 0.5 },
];

/**
 * Keeps small PNG and WebP images as they are. Everything else becomes a JPEG
 * that fits the upload limit. That also removes a photo's hidden details, such
 * as where it was taken.
 */
export async function prepareImage(file: File): Promise<PreparedImage> {
  const bitmap = await createImageBitmap(file);
  const { width, height } = bitmap;
  const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(width, height));

  if (
    scale === 1 &&
    file.size <= MAX_IMAGE_BYTES &&
    file.type !== "image/jpeg"
  ) {
    bitmap.close();
    return { blob: file, width, height, preview: URL.createObjectURL(file) };
  }

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas unavailable");
  let blob: Blob | undefined;
  for (const { quality, shrink } of STEPS) {
    canvas.width = Math.round(width * scale * shrink);
    canvas.height = Math.round(height * scale * shrink);
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    blob = await encode(canvas, quality);
    if (blob.size <= MAX_IMAGE_BYTES) break;
  }
  bitmap.close();
  if (!blob) throw new Error("Encode failed");
  return {
    blob,
    width: canvas.width,
    height: canvas.height,
    preview: URL.createObjectURL(blob),
  };
}

function encode(canvas: HTMLCanvasElement, quality: number) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (result) =>
        result ? resolve(result) : reject(new Error("Encode failed")),
      "image/jpeg",
      quality,
    ),
  );
}
