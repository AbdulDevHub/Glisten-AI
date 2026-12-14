import { settingsRoute, workspaceFrom } from "@/lib/api";
import { leaveTeam } from "@/lib/teams";

export const POST = settingsRoute(
  async (user, body, request) => {
    await leaveTeam(request.headers, await workspaceFrom(user, body));
    return {};
  },
  { access: "anyone" },
);
