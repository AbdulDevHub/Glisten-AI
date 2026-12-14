import { billingWorkspaceFrom, settingsRoute } from "@/lib/api";
import { toSeats } from "@/lib/billing/costs";
import { createCheckout } from "@/lib/billing/stripe";
import { InputError } from "@/lib/errors";

/** Returns a Stripe Checkout page for a plan or a top-up pack. */
export const POST = settingsRoute(async (user, body, request) => {
  const { purchase } = body;
  if (purchase !== "plan" && purchase !== "topup") {
    throw new InputError("Choose what to buy.");
  }
  const workspace = await billingWorkspaceFrom(user, body);
  const seats =
    workspace.teamId && purchase === "plan" ? toSeats(body.seats) : 1;
  if (!seats) throw new InputError("Choose how many seats you need.");
  return {
    url: await createCheckout(
      workspace,
      { purchase, seats, email: user.email },
      request.nextUrl.origin,
    ),
  };
});
