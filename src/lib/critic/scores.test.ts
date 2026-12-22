import assert from "node:assert/strict";
import { test } from "node:test";

import { describeChange, groupScores } from "./scores.ts";

const row = (id: string, project: string, score: number | null) => ({
  id,
  score,
  date: "Dec 1",
  project: { id: project, name: project },
});

test("scores are grouped by project, oldest first", () => {
  const groups = groupScores([
    row("3", "a", 80),
    row("2", "b", 60),
    row("x", "a", null),
    row("1", "a", 70),
  ]);
  assert.deepEqual(
    groups.map(({ id, scores }) => [id, scores.map(({ id }) => id)]),
    [
      ["a", ["1", "3"]],
      ["b", ["2"]],
    ],
  );
});

test("only the newest projects and scores are kept", () => {
  const groups = groupScores(
    [row("4", "a", 1), row("3", "b", 2), row("2", "a", 3), row("1", "a", 4)],
    1,
    2,
  );
  assert.equal(groups.length, 1);
  assert.deepEqual(
    groups[0].scores.map(({ id }) => id),
    ["2", "4"],
  );
});

test("the change is described against the critique before", () => {
  const scores = groupScores([row("2", "a", 82), row("1", "a", 70)])[0].scores;
  assert.equal(describeChange(scores), "Up 12");
  assert.equal(describeChange([...scores].reverse()), "Down 12");
  assert.equal(describeChange(scores.slice(1)), "First score");
  assert.equal(describeChange([scores[0], scores[0]]), "No change");
});
