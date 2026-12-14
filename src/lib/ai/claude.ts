import "server-only";

import Anthropic from "@anthropic-ai/sdk";

import { AiError } from "@/lib/ai/errors";

let client: Anthropic | undefined;

export function getClaude() {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new AiError(
      "The AI service isn't connected yet (ANTHROPIC_API_KEY is missing).",
    );
  }
  // Fail well before the routes' 300 s limit so a run's row is always closed.
  client ??= new Anthropic({ timeout: 150_000, maxRetries: 1 });
  return client;
}

/** Turns SDK errors into messages we can show; passes anything else through. */
export function claudeError(error: unknown) {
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
  if (error instanceof Anthropic.APIError) {
    console.error("[ai] API error:", error.status, error.message);
    return new AiError("The AI service had a problem. Try again.");
  }
  return error;
}
