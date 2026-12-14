import { settingsRoute, workspaceFrom } from "@/lib/api";
import { createTeam, renameTeam, toTeamName } from "@/lib/teams";

/** Creates a team. It needs a plan before anyone can be invited. */
export const POST = settingsRoute(async (_user, { name }, request) => ({
  teamId: await createTeam(request.headers, toTeamName(name)),
}));

export const PATCH = settingsRoute(async (user, body, request) => {
  const workspace = await workspaceFrom(user, body);
  await renameTeam(request.headers, workspace, toTeamName(body.name));
  return {};
});
