import "server-only";

import Anthropic from "@anthropic-ai/sdk";

import { AiError } from "@/lib/ai/errors";

// Fail well before the routes' 300 s limit so a run's row is always closed.
const OPTIONS = { timeout: 150_000, maxRetries: 1 };

let hosted: Anthropic | undefined;

/** A client for our account, or for someone's own key when one is given. */
export function getClaude(ownKey?: string) {
  // Given a key, the SDK ignores the credentials in our environment.
  if (ownKey) return new Anthropic({ ...OPTIONS, apiKey: ownKey });
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new AiError(
      "The AI service isn't connected yet (ANTHROPIC_API_KEY is missing).",
    );
  }
  hosted ??= new Anthropic(OPTIONS);
  return hosted;
}

/** Turns SDK errors into messages we can show; passes anything else through. */
export function claudeError(error: unknown, ownKey = false) {
  if (!(error instanceof Anthropic.APIError)) return error;

  if (ownKey) {
    if (error instanceof Anthropic.AuthenticationError) {
      return new AiError("Your Claude key was rejected. Check it in Settings.");
    }
    if (
      error instanceof Anthropic.PermissionDeniedError ||
      error instanceof Anthropic.NotFoundError
    ) {
      return new AiError("Your Claude key can't use the model Glisten needs.");
    }
    if (error instanceof Anthropic.RateLimitError) {
      return new AiError(
        "Your Claude key reached its rate limit. Try again in a minute.",
      );
    }
    if (/credit balance/i.test(error.message)) {
      return new AiError(
        "Your Claude account is out of credit. Add some in the Anthropic Console.",
      );
    }
  }
  if (error instanceof Anthropic.AuthenticationError) {
    return new AiError("The AI service rejected the API key.");
  }
  if (error instanceof Anthropic.RateLimitError) {
    return new AiError("The AI service is busy. Try again in a minute.");
  }
  if (error instanceof Anthropic.BadRequestError) {
    console.error("[ai] bad request:", error.message);
    return new AiError("The AI service couldn't process this request.");
  }
  console.error("[ai] API error:", error.status, error.message);
  return new AiError("The AI service had a problem. Try again.");
}
