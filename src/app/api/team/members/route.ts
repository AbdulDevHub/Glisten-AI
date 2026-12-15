import { settingsRoute, workspaceFrom } from "@/lib/api";
import { InputError } from "@/lib/errors";
import { toAssignableRole } from "@/lib/roles";
import { changeRole, removeMember } from "@/lib/teams";

export const PATCH = settingsRoute(
  async (user, body, request) => {
    const role = toAssignableRole(body.role);
    if (!role) throw new InputError("Choose a role.");
    await changeRole(
      request.headers,
      await workspaceFrom(user, body),
      String(body.memberId),
      role,
    );
    return {};
  },
  { access: "tools" },
);

export const DELETE = settingsRoute(
  async (user, body, request) => {
    await removeMember(
      request.headers,
      await workspaceFrom(user, body),
      String(body.memberId),
    );
    return {};
  },
  { access: "tools" },
);
