import { billingWorkspaceFrom, settingsRoute } from "@/lib/api";
import { toSeats } from "@/lib/billing/costs";
import { accountOf } from "@/lib/billing/account";
import { checkoutStatus, createCheckout } from "@/lib/billing/stripe";
import { InputError } from "@/lib/errors";

/**
 * Opens a payment for a plan or a top-up pack: a `clientSecret` for our own
 * checkout page or, when `hosted` is true, the `url` of Stripe's.
 */
export const POST = settingsRoute(async (user, body, request) => {
  const { purchase } = body;
  if (purchase !== "plan" && purchase !== "topup") {
    throw new InputError("Choose what to buy.");
  }
  const workspace = await billingWorkspaceFrom(user, body);
  const seats =
    workspace.teamId && purchase === "plan" ? toSeats(body.seats) : 1;
  if (!seats) throw new InputError("Choose how many seats you need.");
  return createCheckout(
    workspace,
    { purchase, seats, email: user.email, hosted: body.hosted === true },
    request.nextUrl.origin,
  );
});

/** Says how a checkout stands. Changes nothing. */
export const PATCH = settingsRoute(async (user, body) => {
  const workspace = await billingWorkspaceFrom(user, body);
  const { sessionId } = body;
  if (typeof sessionId !== "string" || !/^cs_\w+$/.test(sessionId)) {
    throw new InputError("That checkout doesn't exist.", 404);
  }
  return { status: await checkoutStatus(accountOf(workspace), sessionId) };
});
