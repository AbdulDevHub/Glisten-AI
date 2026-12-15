import { settingsRoute, workspaceFrom } from "@/lib/api";
import { moveToTeam } from "@/lib/projects";

/** Moves one of the person's own projects into a team. */
export const POST = settingsRoute(
  async (user, body) => {
    await moveToTeam(String(body.projectId), await workspaceFrom(user, body));
    return {};
  },
  { access: "tools" },
);
