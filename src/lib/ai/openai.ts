import "server-only";

import OpenAI from "openai";

import { AiError } from "@/lib/ai/errors";
import type { AiPart } from "@/lib/ai/stream";

/**
 * A client for someone's own OpenAI key. There is no hosted OpenAI account;
 * the nulls stop the SDK picking one up from environment variables.
 */
export function getOpenAi(ownKey: string) {
  return new OpenAI({
    apiKey: ownKey,
    adminAPIKey: null,
    organization: null,
    project: null,
    timeout: 150_000,
    maxRetries: 1,
  });
}

/** Our request parts as one OpenAI user message. */
export function openAiInput(
  parts: AiPart[],
): OpenAI.Responses.ResponseInputItem[] {
  return [
    {
      role: "user",
      content: parts.map((part) =>
        part.type === "text"
          ? { type: "input_text", text: part.text }
          : {
              type: "input_image",
              detail: "auto",
              image_url: `data:${part.contentType};base64,${part.data.toString("base64")}`,
            },
      ),
    },
  ];
}

/** Turns SDK errors into messages we can show; passes anything else through. */
export function openAiError(error: unknown) {
  if (!(error instanceof OpenAI.APIError)) return error;

  if (error instanceof OpenAI.AuthenticationError) {
    return new AiError("Your OpenAI key was rejected. Check it in Settings.");
  }
  if (
    error instanceof OpenAI.PermissionDeniedError ||
    error instanceof OpenAI.NotFoundError
  ) {
    return new AiError("Your OpenAI key can't use the model Glisten needs.");
  }
  if (error.code === "insufficient_quota") {
    return new AiError(
      "Your OpenAI account is out of credit. Add some on OpenAI's billing page.",
    );
  }
  if (error instanceof OpenAI.RateLimitError) {
    return new AiError(
      "Your OpenAI key reached its rate limit. Try again in a minute.",
    );
  }
  // Only the status and code: OpenAI's messages can quote part of a key.
  console.error("[ai] OpenAI error:", error.status, error.code);
  return new AiError("OpenAI had a problem. Try again.");
}
