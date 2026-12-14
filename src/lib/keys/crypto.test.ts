import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { test } from "node:test";

import { decrypt, encrypt } from "./crypto.ts";

const secret = randomBytes(32).toString("base64");
const key = "test-key-not-a-real-one-1234";

test("a key survives the round trip and isn't readable in storage", () => {
  const stored = encrypt(key, "user-1:anthropic", secret);
  assert.equal(decrypt(stored, "user-1:anthropic", secret), key);
  assert.ok(!stored.includes(key.slice(0, 8)));
});

test("the same key is stored differently each time", () => {
  assert.notEqual(
    encrypt(key, "user-1:anthropic", secret),
    encrypt(key, "user-1:anthropic", secret),
  );
});

test("another user, provider or secret can't read it", () => {
  const stored = encrypt(key, "user-1:anthropic", secret);
  assert.throws(() => decrypt(stored, "user-2:anthropic", secret));
  assert.throws(() => decrypt(stored, "user-1:openai", secret));
  assert.throws(() =>
    decrypt(stored, "user-1:anthropic", randomBytes(32).toString("base64")),
  );
});

test("a changed or cut-off value is rejected", () => {
  const parts = encrypt(key, "c", secret).split(".");
  const flip = (text: string) => (text[0] === "A" ? "B" : "A") + text.slice(1);
  for (const index of [1, 2, 3]) {
    const changed = parts.map((p, i) => (i === index ? flip(p) : p)).join(".");
    assert.throws(() => decrypt(changed, "c", secret));
  }
  const shortTag = [parts[0], parts[1], parts[2].slice(0, 6), parts[3]];
  assert.throws(() => decrypt(shortTag.join("."), "c", secret));
  assert.throws(() => decrypt("nonsense", "c", secret));
});

test("a weak secret is refused", () => {
  assert.throws(() => encrypt(key, "c", "short"), /32 random bytes/);
});
