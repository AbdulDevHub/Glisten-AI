/** Whose keys people can bring. Safe to import in the browser. */
export const KEY_PROVIDERS = ["anthropic", "openai", "gemini"] as const;

export type KeyProvider = (typeof KEY_PROVIDERS)[number];

export const keyNames: Record<KeyProvider, string> = {
  anthropic: "Claude",
  openai: "OpenAI",
  gemini: "Gemini",
};

export function isKeyProvider(value: unknown): value is KeyProvider {
  return (KEY_PROVIDERS as readonly unknown[]).includes(value);
}
