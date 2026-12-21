import assert from "node:assert/strict";
import { test } from "node:test";

import { PRO, TEAM } from "../../lib/billing/costs.ts";
import { discPoints, groupStars, seatPlaces } from "./geometry.ts";

const key = ({ x, y }: { x: number; y: number }) => `${x},${y}`;

test("grouping moves every star to its own place", () => {
  const stars = discPoints(PRO.monthlyCredits, 90);
  for (const size of [1, 2, 4]) {
    const { positions, links } = groupStars(stars, size, 90);
    assert.equal(new Set(positions.map(key)).size, PRO.monthlyCredits);
    const trips = positions.map(({ x, y }, i) =>
      Math.hypot(x - stars[i].x, y - stars[i].y),
    );
    assert.ok(Math.max(...trips) < 30, "no star crosses the disc");
    const groups = links.split("M").length - 1;
    assert.equal(groups, size === 1 ? 0 : PRO.monthlyCredits / size);
  }
});

test("the orbits hold every seat a team can buy", () => {
  assert.equal(seatPlaces(1).length, 1);
  assert.equal(seatPlaces(9).length, 9);
  assert.equal(seatPlaces(TEAM.maxSeats).length, TEAM.maxSeats);
});
