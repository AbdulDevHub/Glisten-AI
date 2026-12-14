import assert from "node:assert/strict";
import { test } from "node:test";

import { hasComponent, parseReply } from "./reply.ts";

const code = `export default function A() {\n  return <p>Hi</p>;\n}`;

test("splits a finished reply into its note and code", () => {
  assert.deepEqual(
    parseReply(`Built a card.\n\n\`\`\`tsx\n${code}\n\`\`\`\n`),
    {
      note: "Built a card.",
      code,
      complete: true,
    },
  );
});

test("handles Windows line endings and a missing note", () => {
  const reply = `\`\`\`tsx\n${code}\n\`\`\``.replace(/\n/g, "\r\n");
  assert.deepEqual(parseReply(reply), { note: "", code, complete: true });
});

test("never shows fence characters while a reply streams in", () => {
  const reply = `Built a card.\n\n\`\`\`tsx\n${code}\n\`\`\``;
  for (let end = 0; end <= reply.length; end++) {
    const parsed = parseReply(reply.slice(0, end));
    assert.ok(!parsed.note.includes("`"), `note at ${end}: ${parsed.note}`);
    assert.ok(!parsed.code.includes("`"), `code at ${end}: ${parsed.code}`);
    assert.ok(code.startsWith(parsed.code), `code at ${end}: ${parsed.code}`);
    assert.equal(parsed.complete, end === reply.length);
  }
});

test("keeps fences that are part of the code", () => {
  const fenced = `const sample = [\n"a",\n\`\n\`\`\`\n\`];\n${code}`;
  assert.equal(parseReply(`Ok.\n\`\`\`tsx\n${fenced}\n\`\`\``).code, fenced);
});

test("accepts bare code without a fence", () => {
  assert.equal(parseReply(`\n${code}\n`).code, code);
  const client = `"use client";\n${code}`;
  assert.equal(parseReply(client).code, client);
});

test("treats a reply without code as a note only", () => {
  const parsed = parseReply("I can't build that.");
  assert.deepEqual(parsed, {
    note: "I can't build that.",
    code: "",
    complete: false,
  });
  assert.equal(hasComponent(parsed.code), false);
});

test("drops text after the code block", () => {
  assert.equal(
    parseReply(`Ok.\n\`\`\`tsx\n${code}\n\`\`\`\nEnjoy!`).code,
    code,
  );
});

test("recognises default exports", () => {
  assert.ok(hasComponent(code));
  assert.ok(hasComponent("const A = () => null;\nexport { A as default };"));
  assert.ok(!hasComponent("export function A() { return null; }"));
});
