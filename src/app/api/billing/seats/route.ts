import { billingWorkspaceFrom, settingsRoute } from "@/lib/api";
import { toSeats } from "@/lib/billing/costs";
import { changeSeats, previewSeats } from "@/lib/billing/seats";
import { InputError } from "@/lib/errors";

type Args = Parameters<Parameters<typeof settingsRoute>[0]>;

async function readRequest(user: Args[0], body: Args[1]) {
  const { teamId } = await billingWorkspaceFrom(user, body);
  if (!teamId) throw new InputError("Seats are for teams.");
  const seats = toSeats(body.seats);
  if (!seats) throw new InputError("Choose how many seats you need.");
  return { teamId, seats };
}

/** Says what a number of seats would cost now. Changes nothing. */
export const POST = settingsRoute(async (user, body) => {
  const { teamId, seats } = await readRequest(user, body);
  return previewSeats(teamId, seats);
});

/** Makes the previewed change. Returns a `url` if Stripe needs a payment. */
export const PATCH = settingsRoute(async (user, body) => {
  const { teamId, seats } = await readRequest(user, body);
  return changeSeats(teamId, {
    from: Number(body.from),
    seats,
    date: Number(body.date),
  });
});
