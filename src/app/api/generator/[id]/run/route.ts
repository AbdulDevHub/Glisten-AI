import { after, NextResponse, type NextRequest } from "next/server";

import { canUseTools } from "@/lib/ai/access";
import { settingsRoute } from "@/lib/api";
import { auth } from "@/lib/auth";
import { getGeneration } from "@/lib/generator/queries";
import { claimVersion, runVersion, stopVersion } from "@/lib/generator/run";
import { InputError } from "@/lib/errors";

// A full page at Max quality can take minutes.
export const maxDuration = 300;

type Context = { params: Promise<{ id: string }> };

/**
 * Builds a queued version, streaming RunEvents as one JSON object per line. It
 * keeps going when the visitor leaves; only DELETE stops it.
 */
export async function POST(request: NextRequest, { params }: Context) {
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

  const encoder = new TextEncoder();
  const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>();
  const writer = writable.getWriter();
  writer.closed.catch(() => {});

  const run = (async () => {
    try {
      for await (const event of runVersion(claimed)) {
        // Not awaited: a visitor who left or is slow mustn't hold up the run.
        writer
          .write(encoder.encode(`${JSON.stringify(event)}\n`))
          .catch(() => {});
      }
    } catch (error) {
      console.error("[generator] stream failed:", error);
    } finally {
      await writer.close().catch(() => {});
    }
  })();
  // Keeps the function alive to finish and save after a disconnect.
  after(() => run);

  return new Response(readable, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    },
  });
}

/** How a version is going, for a page that isn't receiving its stream. */
export async function GET(request: NextRequest, { params }: Context) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  }
  const { id } = await params;
  const number = Number(request.nextUrl.searchParams.get("number"));
  const generation = await getGeneration(id, session.user.id);
  const version = generation?.versions.find((v) => v.number === number);
  if (!version) {
    return NextResponse.json(
      { error: "That version doesn't exist." },
      { status: 404 },
    );
  }
  const { status, reply, code, error } = version;
  return NextResponse.json(
    { status, reply, code, error },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/** Stops a version. Answers with the status it ended up with. */
export async function DELETE(request: NextRequest, { params }: Context) {
  const { id } = await params;
  return settingsRoute(
    async (user, { number }) => ({
      status: await stopVersion(id, Number(number), user.id),
    }),
    { access: "anyone" },
  )(request);
}
