import assert from "node:assert/strict";
import { test } from "node:test";

import {
  canManageBilling,
  canManagePeople,
  toAssignableRole,
} from "./roles.ts";

test("only the owner pays, and only the owner and admins manage people", () => {
  assert.deepEqual(
    (["owner", "admin", "member"] as const).map((role) => [
      canManageBilling(role),
      canManagePeople(role),
    ]),
    [
      [true, true],
      [false, true],
      [false, false],
    ],
  );
});

test("nobody can be made an owner", () => {
  assert.equal(toAssignableRole("admin"), "admin");
  assert.equal(toAssignableRole("member"), "member");
  for (const bad of ["owner", "admin,owner", "", null, ["owner"]]) {
    assert.equal(toAssignableRole(bad), null);
  }
});
