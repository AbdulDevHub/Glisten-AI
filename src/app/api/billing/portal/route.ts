import { settingsRoute } from "@/lib/api";
import { createPortal } from "@/lib/billing/stripe";

/** Returns Stripe's page for managing the plan, card and invoices. */
export const POST = settingsRoute(async (user, _body, request) => ({
  url: await createPortal(user.id, request.nextUrl.origin),
}));
