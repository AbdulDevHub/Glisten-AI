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

/**
 * Stand-in for Claude while we're testing, on Gemini's free tier. Google may
 * use free-tier input to improve its products, so it stops once the site is
 * open to everyone, and it shouldn't see private designs.
 */
export const GEMINI_TEST_MODEL = "gemini-3.8-flash";

/** Adding ANTHROPIC_API_KEY switches back to Claude. */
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
  [GEMINI_TEST_MODEL]: "Gemini Flash (test run)",
};

export function modelName(id: string) {
  return modelNames[id] ?? id;
}
