import "server-only";

import { and, eq } from "drizzle-orm";

import type { KeyProvider } from "@/lib/ai/providers";
import type { RunSource } from "@/lib/ai/runner";
import { db, schema } from "@/lib/db";
import { decrypt, encrypt } from "@/lib/keys/crypto";
import { InputError } from "@/lib/errors";
import type { Workspace } from "@/lib/workspaces";

function encryptionSecret() {
  const secret = process.env.KEY_ENCRYPTION_SECRET;
  if (!secret) {
    throw new InputError(
      "Saving keys isn't set up yet (KEY_ENCRYPTION_SECRET is missing).",
      503,
    );
  }
  return secret;
}

const context = (userId: string, provider: KeyProvider) =>
  `${userId}:${provider}`;

const ownKey = (userId: string, provider: KeyProvider) =>
  and(eq(schema.apiKey.userId, userId), eq(schema.apiKey.provider, provider));

/** Saved keys for the settings page. Never includes the key itself. */
export function listKeys(userId: string) {
  return db.query.apiKey.findMany({
    where: eq(schema.apiKey.userId, userId),
    columns: { provider: true, lastFour: true, createdAt: true },
  });
}

export async function saveKey(
  userId: string,
  provider: KeyProvider,
  key: string,
) {
  const values = {
    encryptedKey: encrypt(key, context(userId, provider), encryptionSecret()),
    lastFour: key.slice(-4),
    createdAt: new Date(),
  };
  await db
    .insert(schema.apiKey)
    .values({ userId, provider, ...values })
    .onConflictDoUpdate({
      target: [schema.apiKey.userId, schema.apiKey.provider],
      set: values,
    });
}

/** Deletes a key. Runs that used it go back to credits, in every workspace. */
export async function deleteKey(userId: string, provider: KeyProvider) {
  await db.transaction(async (tx) => {
    await tx.delete(schema.apiKey).where(ownKey(userId, provider));
    await tx
      .update(schema.userSettings)
      .set({ runWith: "credits" })
      .where(
        and(
          eq(schema.userSettings.userId, userId),
          eq(schema.userSettings.runWith, provider),
        ),
      );
    await tx
      .update(schema.member)
      .set({ runWith: "credits" })
      .where(
        and(
          eq(schema.member.userId, userId),
          eq(schema.member.runWith, provider),
        ),
      );
  });
}

/** Decrypts a key for one run. Keep it on the server and out of logs. */
export async function readKey(userId: string, provider: KeyProvider) {
  const row = await db.query.apiKey.findFirst({
    where: ownKey(userId, provider),
    columns: { encryptedKey: true },
  });
  if (!row) return null;
  const secret = encryptionSecret();
  try {
    return decrypt(row.encryptedKey, context(userId, provider), secret);
  } catch {
    throw new InputError(
      "Your saved API key couldn't be read. Add it again in Settings.",
    );
  }
}

const membership = (userId: string, teamId: string) =>
  and(
    eq(schema.member.userId, userId),
    eq(schema.member.organizationId, teamId),
  );

/** What someone's runs use. Each workspace remembers its own choice. */
export async function getRunWith({
  userId,
  teamId,
}: Workspace): Promise<RunSource> {
  const row = teamId
    ? await db.query.member.findFirst({ where: membership(userId, teamId) })
    : await db.query.userSettings.findFirst({
        where: eq(schema.userSettings.userId, userId),
      });
  return row?.runWith ?? "credits";
}

export async function setRunWith(
  { userId, teamId }: Workspace,
  runWith: RunSource,
) {
  if (runWith !== "credits") {
    const key = await db.query.apiKey.findFirst({
      where: ownKey(userId, runWith),
      columns: { provider: true },
    });
    if (!key) throw new InputError("Add that key first.");
  }
  if (teamId) {
    await db
      .update(schema.member)
      .set({ runWith })
      .where(membership(userId, teamId));
    return;
  }
  await db
    .insert(schema.userSettings)
    .values({ userId, runWith })
    .onConflictDoUpdate({
      target: schema.userSettings.userId,
      set: { runWith },
    });
}
