/** Browser-side image prep shared by the critic and generator forms. */
export type PreparedImage = {
  blob: Blob;
  width: number;
  height: number;
  preview: string;
};

export const ACCEPTED_IMAGES = ["image/png", "image/jpeg", "image/webp"];

export const MAX_IMAGE_EDGE = 2400;
const MAX_UPLOAD_BYTES = 3.5 * 1024 * 1024;

/** Keeps small images as they are; scales big ones down to JPEG. */
export async function prepareImage(file: File): Promise<PreparedImage> {
  const bitmap = await createImageBitmap(file);
  const { width, height } = bitmap;
  const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(width, height));

  if (scale === 1 && file.size <= MAX_UPLOAD_BYTES) {
    bitmap.close();
    return { blob: file, width, height, preview: URL.createObjectURL(file) };
  }

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas unavailable");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (result) =>
        result ? resolve(result) : reject(new Error("Encode failed")),
      "image/jpeg",
      0.9,
    ),
  );
  return {
    blob,
    width: canvas.width,
    height: canvas.height,
    preview: URL.createObjectURL(blob),
  };
}
