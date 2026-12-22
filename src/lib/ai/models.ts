import { isOpen } from "./access.ts";

/** Hosted runs use Sonnet; "Max quality" switches to Opus (AGENTS.md). */
export const MODELS = {
  standard: "claude-sonnet-5-5",
  max: "claude-opus-5-5",
} as const;

/** For people's own OpenAI keys; hosted runs never use OpenAI. */
export const OPENAI_MODELS = {
  standard: "gpt-6.2-sol",
  max: "gpt-6.3-astra",
} as const;

/** For people's own Gemini keys. "max" has no free tier at Google. */
export const GEMINI_MODELS = {
  standard: "gemini-3.8-flash",
  max: "gemini-4-carbon",
} as const;

/**
 * Whether Gemini's free tier stands in for Claude on credit runs, while we're
 * testing. Google may use free-tier input to improve its products, so it stops
 * once the site is open to everyone, and it shouldn't see private designs.
 * Adding ANTHROPIC_API_KEY switches back to Claude.
 */
export function geminiStandsIn() {
  return (
    !isOpen() &&
    Boolean(process.env.GEMINI_API_KEY) &&
    !process.env.ANTHROPIC_API_KEY
  );
}

const modelNames: Record<string, string> = {
  [MODELS.standard]: "Claude Sonnet",
  [MODELS.max]: "Claude Opus",
  [OPENAI_MODELS.standard]: "GPT-6.2 Sol",
  [OPENAI_MODELS.max]: "GPT-6.3 Astra",
  [GEMINI_MODELS.standard]: "Gemini 3.8 Flash",
  [GEMINI_MODELS.max]: "Gemini 4 Carbon",
};

export function modelName(id: string) {
  return modelNames[id] ?? id;
}
