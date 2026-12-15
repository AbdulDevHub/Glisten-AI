import { settingsRoute } from "@/lib/api";
import { acceptInvite, declineInvite } from "@/lib/teams";

/** Accepts or declines an invite sent to the signed-in person. */
export const POST = settingsRoute(
  async (_user, { invitationId, accept }, request) => {
    const respond = accept === true ? acceptInvite : declineInvite;
    await respond(request.headers, String(invitationId));
    return {};
  },
  { access: "anyone" },
);
