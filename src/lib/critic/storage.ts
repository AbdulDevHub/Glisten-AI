import "server-only";

import { del, get, put } from "@vercel/blob";

/**
 * Critique images live in a private Vercel Blob store. They are only ever
 * served through /api/critic/image/[id], which checks ownership first.
 */
export function blobConfigured() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

export async function storeImage(
  pathname: string,
  data: Buffer,
  contentType: string,
) {
  const blob = await put(pathname, data, {
    access: "private",
    contentType,
    addRandomSuffix: true,
  });
  return blob.pathname;
}

/** Fine for images that are already gone, so it can be repeated. */
export async function deleteImages(pathnames: string[]) {
  for (let i = 0; i < pathnames.length; i += 100) {
    await del(pathnames.slice(i, i + 100));
  }
}

export async function readImage(pathname: string) {
  return get(pathname, { access: "private" });
}
