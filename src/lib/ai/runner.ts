import "server-only";

import {
  GEMINI_TEST_MODEL,
  geminiStandsIn,
  MODELS,
  OPENAI_MODELS,
} from "@/lib/ai/models";
import { accountOf, getSubscription } from "@/lib/billing/account";
import { InputError } from "@/lib/errors";
import { getRunWith, readKey } from "@/lib/keys/store";
import type { Workspace } from "@/lib/workspaces";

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
 * falls back from someone's own key to ours, or the other way round. A team
 * without a plan is read-only, so nothing runs there, even on own keys.
 */
export async function resolveRunner(
  workspace: Workspace,
  maxQuality: boolean,
): Promise<Runner> {
  if (workspace.teamId && !(await getSubscription(accountOf(workspace)))) {
    throw new InputError(
      `${workspace.name} has no active plan, so it's read-only. Its owner can subscribe in Settings, under Billing.`,
      402,
    );
  }
  const source = await getRunWith(workspace);
  const tier = maxQuality ? "max" : "standard";

  if (source === "credits") {
    return geminiStandsIn()
      ? { source, provider: "gemini", model: GEMINI_TEST_MODEL }
      : { source, provider: "anthropic", model: MODELS[tier] };
  }

  const apiKey = await readKey(workspace.userId, source);
  if (!apiKey) {
    throw new InputError("Your API key is missing. Add it in Settings.");
  }
  const model = source === "openai" ? OPENAI_MODELS[tier] : MODELS[tier];
  return { source, provider: source, model, apiKey };
}
