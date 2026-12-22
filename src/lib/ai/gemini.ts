import "server-only";

import { setTimeout } from "node:timers/promises";

import { AiError } from "@/lib/ai/errors";
import { GEMINI_MODELS } from "@/lib/ai/models";
import type { Runner } from "@/lib/ai/runner";

const API = "https://generativelanguage.googleapis.com/v1beta/models/";

const BUSY = "Gemini is too busy right now. Try again in a minute.";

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
export function callGemini(
  { source, model, apiKey }: Runner,
  method: "generateContent" | "streamGenerateContent?alt=sse",
  body: unknown,
  signal: AbortSignal,
) {
  // Our key is only for runs on credits, never a stand-in for a missing one.
  const ownKey = source !== "credits";
  const key = ownKey ? apiKey : process.env.GEMINI_API_KEY;
  if (!key) throw new AiError("The Gemini key is missing.");
  return request(
    `${model}:${method}`,
    {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify(body),
      signal,
    },
    ownKey,
  );
}

/** Looks up the model we use, which is free, to prove someone's key works. */
export async function checkGeminiKey(key: string) {
  await request(
    GEMINI_MODELS.standard,
    { headers: { "x-goog-api-key": key }, signal: AbortSignal.timeout(15_000) },
    true,
  );
}

async function request(path: string, init: RequestInit, ownKey: boolean) {
  let response: Response;
  try {
    response = await fetch(API + path, init);
    // Google is often too busy for a moment, so ask once more.
    if (response.status === 503) {
      await response.body?.cancel();
      await setTimeout(2000, undefined, { signal: init.signal ?? undefined });
      response = await fetch(API + path, init);
    }
  } catch (error) {
    // A cancelled run isn't a fault worth logging.
    if (!init.signal?.aborted) {
      console.error("[ai] Gemini request failed:", error);
    }
    throw new AiError("Gemini couldn't be reached. Try again.");
  }
  if (response.ok) return response;

  const busy = response.status === 503;
  const details = (await response.text().catch(() => "")).slice(0, 2000);
  if (ownKey) {
    // Only the status: the details can describe someone's own Google project.
    console.error("[ai] Gemini error on an own key:", response.status);
    throw new AiError(
      busy ? BUSY : ownKeyError(response.status, details, path),
    );
  }
  console.error("[ai] Gemini error:", response.status, details);
  if (busy) throw new AiError(BUSY);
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

function ownKeyError(status: number, details: string, path: string) {
  if (status === 401 || details.includes("API_KEY_INVALID")) {
    return "Your Gemini key was rejected. Check it in Settings.";
  }
  if (status === 402) {
    return "Your Google account is out of Gemini credit. Add some in Google AI Studio.";
  }
  if (status === 403 || status === 404) {
    return "Your Gemini key can't use the model Glisten needs.";
  }
  if (status === 429) {
    return path.startsWith(GEMINI_MODELS.max)
      ? "Your Gemini key reached its limit. Max quality needs billing turned on in Google AI Studio."
      : "Your Gemini key reached its limit. Wait a minute, or try again tomorrow.";
  }
  if (details.includes("FAILED_PRECONDITION")) {
    return "Google needs billing turned on for this key. You can do that in Google AI Studio.";
  }
  return "Gemini had a problem. Try again.";
}

/** The answer text in a chunk, without the model's thinking. */
export function geminiText(chunk: GeminiChunk) {
  return (chunk.candidates?.[0]?.content?.parts ?? [])
    .filter((part) => !part.thought)
    .map((part) => part.text ?? "")
    .join("");
}

/** Thinking is billed as output. */
export function geminiTokens({ usageMetadata: usage }: GeminiChunk) {
  return (
    usage && {
      input: usage.promptTokenCount ?? 0,
      output:
        (usage.candidatesTokenCount ?? 0) + (usage.thoughtsTokenCount ?? 0),
    }
  );
}
