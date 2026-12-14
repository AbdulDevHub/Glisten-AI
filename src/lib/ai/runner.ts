import "server-only";

import {
  GEMINI_TEST_MODEL,
  geminiStandsIn,
  MODELS,
  OPENAI_MODELS,
} from "@/lib/ai/models";
import { getRunWith, readKey } from "@/lib/keys/store";
import { InputError } from "@/lib/projects";

export type KeyProvider = "anthropic" | "openai";
/** What pays for a run: hosted credits, or the person's own key. */
export type RunSource = "credits" | KeyProvider;

export type Runner = {
  source: RunSource;
  provider: KeyProvider | "gemini";
  model: string;
  /** The person's own key; hosted runs leave it out and use ours. */
  apiKey?: string;
};

/**
 * Decides which AI account runs a job, from the "Run with" setting. It never
 * falls back from someone's own key to ours, or the other way round.
 */
export async function resolveRunner(
  userId: string,
  maxQuality: boolean,
): Promise<Runner> {
  const source = await getRunWith(userId);
  const tier = maxQuality ? "max" : "standard";

  if (source === "credits") {
    return geminiStandsIn()
      ? { source, provider: "gemini", model: GEMINI_TEST_MODEL }
      : { source, provider: "anthropic", model: MODELS[tier] };
  }

  const apiKey = await readKey(userId, source);
  if (!apiKey) {
    throw new InputError("Your API key is missing. Add it in Settings.");
  }
  const model = source === "openai" ? OPENAI_MODELS[tier] : MODELS[tier];
  return { source, provider: source, model, apiKey };
}
