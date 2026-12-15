import { settingsRoute, workspaceFrom } from "@/lib/api";
import { InputError } from "@/lib/errors";
import { toAssignableRole } from "@/lib/roles";
import { cancelInvite, inviteMember } from "@/lib/teams";
import { personName } from "@/lib/workspaces";

/** Invites someone; `emailed` says whether the email went out. */
export const POST = settingsRoute(
  async (user, body, request) => {
    const role = toAssignableRole(body.role);
    if (!role) throw new InputError("Choose a role.");
    return inviteMember(request.headers, await workspaceFrom(user, body), {
      email: typeof body.email === "string" ? body.email.trim() : "",
      role,
      inviter: personName(user),
      origin: request.nextUrl.origin,
    });
  },
  { access: "tools" },
);

export const DELETE = settingsRoute(
  async (user, body, request) => {
    await cancelInvite(
      request.headers,
      await workspaceFrom(user, body),
      String(body.invitationId),
    );
    return {};
  },
  { access: "tools" },
);
