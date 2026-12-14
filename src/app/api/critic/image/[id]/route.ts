import { type NextRequest } from "next/server";

import { auth } from "@/lib/auth";
import { getImageForUser } from "@/lib/critic/queries";
import { readImage } from "@/lib/critic/storage";

/** Streams a private critique image to people who may open its project. */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return new Response("Unauthorized", { status: 401 });

  const { id } = await params;
  const image = await getImageForUser(id, session.user.id);
  if (!image) return new Response("Not found", { status: 404 });

  const result = await readImage(image.blobPathname);
  if (!result || result.statusCode !== 200) {
    return new Response("Not found", { status: 404 });
  }

  return new Response(result.stream, {
    headers: {
      "Content-Type": image.contentType,
      "X-Content-Type-Options": "nosniff",
      // Images never change once stored; keep them in this browser only.
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
}
