import { settingsRoute } from "@/lib/api";
import { createCheckout } from "@/lib/billing/stripe";
import { InputError } from "@/lib/projects";

/** Returns a Stripe Checkout page for Pro or a top-up pack. */
export const POST = settingsRoute(async (user, { purchase }, request) => {
  if (purchase !== "pro" && purchase !== "topup") {
    throw new InputError("Choose what to buy.");
  }
  return { url: await createCheckout(user, purchase, request.nextUrl.origin) };
});
