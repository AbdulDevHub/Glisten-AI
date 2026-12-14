import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/**
 * Encrypts people's API keys (AES-256-GCM). `context` is the owner and
 * provider: a stored value copied to another row won't decrypt there.
 */
const VERSION = "v1";

function secretKey(secret: string) {
  const key = Buffer.from(secret, "base64");
  if (key.length !== 32) {
    throw new Error("KEY_ENCRYPTION_SECRET must be 32 random bytes in base64.");
  }
  return key;
}

export function encrypt(text: string, context: string, secret: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", secretKey(secret), iv);
  cipher.setAAD(Buffer.from(context));
  const data = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return [VERSION, iv, cipher.getAuthTag(), data]
    .map((part) =>
      typeof part === "string" ? part : part.toString("base64url"),
    )
    .join(".");
}

/** Throws when the value was changed or the context or secret is wrong. */
export function decrypt(stored: string, context: string, secret: string) {
  const [version, iv, tag, data] = stored.split(".");
  if (version !== VERSION || !iv || !tag || !data) {
    throw new Error("Unknown encrypted value.");
  }
  const decipher = createDecipheriv(
    "aes-256-gcm",
    secretKey(secret),
    Buffer.from(iv, "base64url"),
    { authTagLength: 16 },
  );
  decipher.setAAD(Buffer.from(context));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(data, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}
