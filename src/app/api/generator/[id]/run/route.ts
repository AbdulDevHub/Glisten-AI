import { after, NextResponse, type NextRequest } from "next/server";

import { canUseTools } from "@/lib/ai/access";
import { auth } from "@/lib/auth";
import { claimVersion, runVersion } from "@/lib/generator/run";
import { InputError } from "@/lib/errors";

// A full page at Max quality can take minutes. Vercel stops this function when
// the visitor leaves (supportsCancellation in vercel.json).
export const maxDuration = 300;

/** Builds a queued version, streaming RunEvents as one JSON object per line. */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  }
  if (!canUseTools(session.user.email)) {
    return NextResponse.json(
      { error: "The generator isn't open yet." },
      { status: 403 },
    );
  }

  const { id } = await params;
  const body = (await request.json().catch(() => null)) as {
    number?: unknown;
  } | null;
  let claimed: Awaited<ReturnType<typeof claimVersion>>;
  try {
    claimed = await claimVersion(id, Number(body?.number), session.user.id);
  } catch (error) {
    if (!(error instanceof InputError)) throw error;
    return NextResponse.json(
      { error: error.message },
      { status: error.status },
    );
  }
  if (!claimed) {
    return NextResponse.json(
      { error: "That version doesn't exist or has already run." },
      { status: 409 },
    );
  }

  const stop = new AbortController();
  request.signal.addEventListener("abort", () => stop.abort());
  if (request.signal.aborted) stop.abort();

  const encoder = new TextEncoder();
  const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>();
  const writer = writable.getWriter();
  // The reader going away is the same as pressing Stop.
  writer.closed.catch(() => stop.abort());

  const run = (async () => {
    try {
      for await (const event of runVersion(claimed, stop.signal)) {
        await writer
          .write(encoder.encode(`${JSON.stringify(event)}\n`))
          .catch(() => stop.abort());
      }
    } catch (error) {
      console.error("[generator] stream failed:", error);
    } finally {
      await writer.close().catch(() => {});
    }
  })();
  // Keeps the function alive to save the result after a disconnect.
  after(() => run);

  return new Response(readable, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    },
  });
}
