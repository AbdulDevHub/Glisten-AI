import "server-only";

import { AiError } from "@/lib/ai/errors";
import { GEMINI_TEST_MODEL } from "@/lib/ai/models";

/** One chunk of a Gemini answer (the whole answer when not streaming). */
export type GeminiChunk = {
  candidates?: {
    finishReason?: string;
    content?: { parts?: { text?: string; thought?: boolean }[] };
  }[];
  promptFeedback?: { blockReason?: string };
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    thoughtsTokenCount?: number;
  };
};

/** Calls Gemini's REST API; throws an AiError unless the response is OK. */
export async function callGemini(
  method: "generateContent" | "streamGenerateContent?alt=sse",
  body: unknown,
  signal: AbortSignal,
) {
  let response: Response;
  try {
    response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_TEST_MODEL}:${method}`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY ?? "",
        },
        body: JSON.stringify(body),
        signal,
      },
    );
  } catch (error) {
    // A cancelled run isn't a fault worth logging.
    if (!signal.aborted) console.error("[ai] Gemini request failed:", error);
    throw new AiError("Gemini couldn't be reached. Try again.");
  }
  if (response.ok) return response;

  const details = (await response.text().catch(() => "")).slice(0, 1000);
  console.error("[ai] Gemini error:", response.status, details);
  if (response.status === 429) {
    throw new AiError(
      "Gemini's free limit was reached. Wait a minute, or try again tomorrow.",
    );
  }
  if (details.includes("API_KEY_INVALID")) {
    throw new AiError("Gemini rejected the API key (GEMINI_API_KEY).");
  }
  throw new AiError("Gemini had a problem. Try again.");
}

/** The answer text in a chunk, without the model's thinking. */
export function geminiText(chunk: GeminiChunk) {
  return (chunk.candidates?.[0]?.content?.parts ?? [])
    .filter((part) => !part.thought)
    .map((part) => part.text ?? "")
    .join("");
}
