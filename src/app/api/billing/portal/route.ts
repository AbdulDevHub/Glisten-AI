import { billingWorkspaceFrom, settingsRoute } from "@/lib/api";
import { accountOf } from "@/lib/billing/account";
import { createPortal } from "@/lib/billing/stripe";

/** Returns Stripe's page for managing the plan, card and invoices. */
export const POST = settingsRoute(
  async (user, body, request) => ({
    url: await createPortal(
      accountOf(await billingWorkspaceFrom(user, body)),
      request.nextUrl.origin,
    ),
  }),
  { access: "anyone" },
);
