import "server-only";

import { claudeError, getClaude } from "@/lib/ai/claude";
import { AiError } from "@/lib/ai/errors";
import { checkGeminiKey } from "@/lib/ai/gemini";
import { MODELS, OPENAI_MODELS } from "@/lib/ai/models";
import { getOpenAi, openAiError } from "@/lib/ai/openai";
import type { KeyProvider } from "@/lib/ai/providers";

/** Looks up the model we use, which is free, to prove the key works. */
export async function checkKey(provider: KeyProvider, key: string) {
  if (provider === "gemini") return checkGeminiKey(key);
  const options = { timeout: 15_000, maxRetries: 1 };
  try {
    if (provider === "anthropic") {
      await getClaude(key).models.retrieve(MODELS.standard, {}, options);
    } else {
      await getOpenAi(key).models.retrieve(OPENAI_MODELS.standard, options);
    }
  } catch (error) {
    const known =
      provider === "anthropic" ? claudeError(error, true) : openAiError(error);
    if (known instanceof AiError) throw known;
    throw error;
  }
}
