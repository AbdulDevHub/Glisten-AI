import { settingsRoute, workspaceFrom } from "@/lib/api";
import { handOver } from "@/lib/teams";

/** Hands the team to another member. */
export const POST = settingsRoute(
  async (user, body) => {
    await handOver(await workspaceFrom(user, body), String(body.memberId));
    return {};
  },
  { access: "anyone" },
);
