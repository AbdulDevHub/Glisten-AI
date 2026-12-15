import "server-only";

import { NextResponse, type NextRequest } from "next/server";

import { canBuy, canUseTools } from "@/lib/ai/access";
import { AiError } from "@/lib/ai/errors";
import { auth } from "@/lib/auth";
import { InputError } from "@/lib/errors";
import { canManageBilling } from "@/lib/roles";
import { findWorkspace } from "@/lib/workspaces";

type User = { id: string; name: string; email: string; signedInAt: Date };
type Body = Record<string, unknown>;

/**
 * Wraps a JSON route for signed-in people: passes the user and the request
 * body on, and turns known errors into `{ error }` responses. `access` says who
 * it's for: people who can buy (the default), those who can use the tools, or
 * anyone signed in (leaving, cancelling and deleting must always work).
 */
export function settingsRoute(
  handler: (user: User, body: Body, request: NextRequest) => Promise<object>,
  { access = "buy" }: { access?: "buy" | "tools" | "anyone" } = {},
) {
  return async (request: NextRequest) => {
    const fail = (status: number, error: string) =>
      NextResponse.json({ error }, { status });

    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) return fail(401, "Sign in first.");
    const { id, name, email } = session.user;
    if (
      (access === "buy" && !canBuy(email)) ||
      (access === "tools" && !canUseTools(email))
    ) {
      return fail(403, "This isn't open yet.");
    }
    const body: unknown = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return fail(400, "The request couldn't be read.");
    }
    try {
      const signedInAt = new Date(session.session.createdAt);
      return NextResponse.json(
        await handler({ id, name, email, signedInAt }, body as Body, request),
      );
    } catch (error) {
      if (error instanceof InputError) return fail(error.status, error.message);
      if (error instanceof AiError) return fail(400, error.message);
      console.error(`[settings] ${request.nextUrl.pathname} failed:`, error);
      return fail(500, "Something went wrong on our side. Try again.");
    }
  };
}

/**
 * The workspace a settings page was showing. Pages send it with each change,
 * so a tab left open on one workspace can't change another.
 */
export async function workspaceFrom(user: User, { teamId }: Body) {
  const workspace = await findWorkspace(
    user.id,
    typeof teamId === "string" ? teamId : null,
  );
  if (!workspace) throw new InputError("You're no longer in that team.", 403);
  return workspace;
}

/** The same, for changes only whoever pays can make. */
export async function billingWorkspaceFrom(user: User, body: Body) {
  const workspace = await workspaceFrom(user, body);
  if (!canManageBilling(workspace.role)) {
    throw new InputError("Only the team's owner can change billing.", 403);
  }
  return workspace;
}
