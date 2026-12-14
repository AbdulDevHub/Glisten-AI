import type { KeyProvider } from "@/lib/ai/runner";
import { settingsRoute, workspaceFrom } from "@/lib/api";
import { checkKey } from "@/lib/keys/check";
import { deleteKey, listKeys, saveKey, setRunWith } from "@/lib/keys/store";
import { InputError } from "@/lib/errors";

function toProvider(value: unknown): KeyProvider {
  if (value === "anthropic" || value === "openai") return value;
  throw new InputError("Choose Claude or OpenAI.");
}

/** Checks a key with its provider, then saves it encrypted. */
export const POST = settingsRoute(
  async (user, body) => {
    const provider = toProvider(body.provider);
    const key = typeof body.key === "string" ? body.key.trim() : "";
    if (!/^[\x21-\x7e]{20,400}$/.test(key)) {
      throw new InputError("That doesn't look like an API key.");
    }
    await checkKey(provider, key);
    const first = (await listKeys(user.id)).length === 0;
    await saveKey(user.id, provider, key);
    // Someone adding their first key wants to use it, where they added it.
    if (first) await setRunWith(await workspaceFrom(user, body), provider);
    return { inUse: first };
  },
  { access: "tools" },
);

export const DELETE = settingsRoute(
  async (user, body) => {
    await deleteKey(user.id, toProvider(body.provider));
    return {};
  },
  { access: "anyone" },
);

/** Sets what runs use in one workspace: credits, or one of the saved keys. */
export const PATCH = settingsRoute(
  async (user, body) => {
    const { runWith } = body;
    await setRunWith(
      await workspaceFrom(user, body),
      runWith === "credits" ? runWith : toProvider(runWith),
    );
    return {};
  },
  { access: "tools" },
);
