import "server-only";

import { checkBotId } from "botid/server";

/**
 * Whether Vercel BotID thinks a script sent this request. Only works on the
 * paths in instrumentation-client.ts. Outside Vercel it always says no, and an
 * outage lets people through: the rate and daily limits still apply.
 */
export async function isBot() {
  if (!process.env.VERCEL) return false;
  try {
    return (await checkBotId()).isBot;
  } catch (error) {
    console.error("[bots] the check failed:", error);
    return false;
  }
}

export const BOT_MESSAGE =
  "We couldn't confirm you're a person. Reload the page and try again.";
