import assert from "node:assert/strict";
import { test } from "node:test";

import { allocateCredits, runCost } from "./costs.ts";

const soon = new Date("2027-01-10");
const later = new Date("2027-02-10");

test("costs match the pricing page", () => {
  assert.equal(runCost("critique", false), 1);
  assert.equal(runCost("generate", false), 2);
  assert.equal(runCost("tweak", false), 1);
  assert.equal(runCost("generate", true), 4);
});

test("monthly credits are spent before top-ups", () => {
  const grants = [
    { id: "topup", remaining: 100, expiresAt: null },
    { id: "late", remaining: 5, expiresAt: later },
    { id: "early", remaining: 1, expiresAt: soon },
  ];
  assert.deepEqual(allocateCredits(grants, 1), [
    { grantId: "early", amount: 1 },
  ]);
  assert.deepEqual(allocateCredits(grants, 8), [
    { grantId: "early", amount: 1 },
    { grantId: "late", amount: 5 },
    { grantId: "topup", amount: 2 },
  ]);
});

test("never spends more than there is", () => {
  const grants = [{ id: "a", remaining: 3, expiresAt: soon }];
  assert.equal(allocateCredits(grants, 4), null);
  assert.equal(allocateCredits([], 1), null);
  assert.deepEqual(allocateCredits(grants, 3), [{ grantId: "a", amount: 3 }]);
});

test("skips empty grants, and several top-ups add up", () => {
  const grants = [
    { id: "empty", remaining: 0, expiresAt: soon },
    { id: "one", remaining: 1, expiresAt: null },
    { id: "two", remaining: 9, expiresAt: null },
  ];
  assert.deepEqual(allocateCredits(grants, 2), [
    { grantId: "one", amount: 1 },
    { grantId: "two", amount: 1 },
  ]);
});

test("a free run needs no grants", () => {
  assert.deepEqual(allocateCredits([], 0), []);
});
