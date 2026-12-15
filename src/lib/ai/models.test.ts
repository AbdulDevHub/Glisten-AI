import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

import { geminiStandsIn } from "./models.ts";

const names = ["GEMINI_API_KEY", "ANTHROPIC_API_KEY", "OPEN_TO_EVERYONE"];
const before = names.map((name) => process.env[name]);

function setEnv(values: (string | undefined)[]) {
  names.forEach((name, i) => {
    if (values[i] === undefined) delete process.env[name];
    else process.env[name] = values[i];
  });
}
afterEach(() => setEnv(before));

test("Gemini stands in only until there's a Claude key or the site opens", () => {
  setEnv(["key", "", ""]);
  assert.equal(geminiStandsIn(), true);
  setEnv(["key", "claude", ""]);
  assert.equal(geminiStandsIn(), false);
  setEnv(["key", "", "true"]);
  assert.equal(geminiStandsIn(), false);
  setEnv(["", "", ""]);
  assert.equal(geminiStandsIn(), false);
});
