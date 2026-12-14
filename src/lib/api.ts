import "server-only";

import { NextResponse, type NextRequest } from "next/server";

import { canUseAi } from "@/lib/ai/access";
import { AiError } from "@/lib/ai/errors";
import { auth } from "@/lib/auth";
import { InputError } from "@/lib/projects";

type User = { id: string; email: string };
type Body = Record<string, unknown>;

/**
 * Wraps a JSON route for approved, signed-in people: passes the user and the
 * request body on, and turns known errors into `{ error }` responses.
 */
export function settingsRoute(
  handler: (user: User, body: Body, request: NextRequest) => Promise<object>,
) {
  return async (request: NextRequest) => {
    const fail = (status: number, error: string) =>
      NextResponse.json({ error }, { status });

    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) return fail(401, "Sign in first.");
    if (!canUseAi(session.user.email)) {
      return fail(403, "This opens when Glisten launches.");
    }
    const body: unknown = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return fail(400, "The request couldn't be read.");
    }
    try {
      const { id, email } = session.user;
      return NextResponse.json(
        await handler({ id, email }, body as Body, request),
      );
    } catch (error) {
      if (error instanceof InputError) return fail(error.status, error.message);
      if (error instanceof AiError) return fail(400, error.message);
      console.error(`[settings] ${request.nextUrl.pathname} failed:`, error);
      return fail(500, "Something went wrong on our side. Try again.");
    }
  };
}
