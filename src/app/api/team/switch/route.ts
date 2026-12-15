import { settingsRoute } from "@/lib/api";
import { switchWorkspace } from "@/lib/teams";

/** Opens another workspace; without a `teamId`, the personal one. */
export const POST = settingsRoute(
  async (_user, { teamId }, request) => {
    await switchWorkspace(
      request.headers,
      typeof teamId === "string" ? teamId : null,
    );
    return {};
  },
  { access: "anyone" },
);
