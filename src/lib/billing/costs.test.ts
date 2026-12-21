import assert from "node:assert/strict";
import { test } from "node:test";

import {
  allocateCredits,
  monthOnPro,
  priceLabel,
  proratedCredits,
  runCost,
  TEAM,
  toSeats,
} from "./costs.ts";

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

test("seats added mid-month get the share of credits that was paid for", () => {
  assert.equal(proratedCredits(TEAM.priceCents), TEAM.monthlyCredits);
  assert.equal(proratedCredits(3 * TEAM.priceCents), 3 * TEAM.monthlyCredits);
  assert.equal(proratedCredits(TEAM.priceCents / 2), TEAM.monthlyCredits / 2);
  assert.equal(proratedCredits(0), 0);
  assert.equal(proratedCredits(-500), 0);
});

test("accepts only a whole number of seats that can be bought", () => {
  assert.equal(toSeats("3"), 3);
  assert.equal(toSeats(TEAM.maxSeats), TEAM.maxSeats);
  for (const bad of [0, -1, 1.5, TEAM.maxSeats + 1, "", "x", null, undefined]) {
    assert.equal(toSeats(bad), null);
  }
});

test("prices show cents only when there are any", () => {
  assert.equal(priceLabel({ priceCents: 2900 }), "$29");
  assert.equal(priceLabel({ priceCents: 1450 }), "$14.50");
  assert.equal(priceLabel({ priceCents: 0 }), "$0");
});

test("a month on Pro adds top-ups only once the plan runs out", () => {
  assert.deepEqual(monthOnPro(0), { topUps: 0, left: 200, priceCents: 1200 });
  assert.deepEqual(monthOnPro(200), { topUps: 0, left: 0, priceCents: 1200 });
  assert.deepEqual(monthOnPro(201), { topUps: 1, left: 99, priceCents: 2200 });
  assert.deepEqual(monthOnPro(450), { topUps: 3, left: 50, priceCents: 4200 });
});
