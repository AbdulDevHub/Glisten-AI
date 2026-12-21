/** Where the stars sit in the price card pictures. Pure, so it can be tested. */
export type Point = { x: number; y: number };

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/** Rounded, so the server and every browser print the same markup. */
function round(value: number) {
  return Math.round(value * 100) / 100;
}

/** A four-pointed star around 0,0, like the one in the logo. */
export function starPath(radius: number) {
  const r = round(radius);
  const c = round(radius * 0.2);
  return `M0-${r}Q${c}-${c} ${r} 0 ${c} ${c} 0 ${r}-${c} ${c}-${r} 0-${c}-${c} 0-${r}Z`;
}

/** Faint background stars, spread evenly but not in rows. Always the same. */
export function dust(count: number, width: number, height: number) {
  return Array.from({ length: count }, (_, i) => ({
    x: round(((i * 0.7549) % 1) * width),
    y: round(((i * 0.5698) % 1) * height),
    size: 0.8 + ((i * 0.618) % 1) * 1.6,
  }));
}

/** Evenly fills a disc, from the middle outwards, like a sunflower's seeds. */
export function discPoints(count: number, radius: number): Point[] {
  return Array.from({ length: count }, (_, i) => {
    const distance = radius * Math.sqrt((i + 0.5) / count);
    return {
      x: round(distance * Math.cos(i * GOLDEN_ANGLE)),
      y: round(distance * Math.sin(i * GOLDEN_ANGLE)),
    };
  });
}

/**
 * Gathers a disc of stars into groups of `size` (one group per run), with
 * short trips, so each star keeps its part of the disc.
 */
export function groupStars(stars: Point[], size: number, radius: number) {
  if (size <= 1) return { positions: stars, links: "" };

  const groups = discPoints(Math.floor(stars.length / size), radius);
  const spread = (radius / Math.sqrt(groups.length)) * 0.38;
  const slots = groups.map((group) => {
    const tilt = Math.atan2(group.y, group.x);
    return Array.from({ length: size }, (_, i) => {
      const angle = tilt + (i / size) * Math.PI * 2;
      return {
        x: round(group.x + spread * Math.cos(angle)),
        y: round(group.y + spread * Math.sin(angle)),
      };
    });
  });

  // Stars and slots both run from the middle outwards. Swap places for as
  // long as that shortens the two trips.
  const positions = [...slots.flat(), ...stars.slice(groups.length * size)];
  const trip = (star: number, place: number) =>
    (stars[star].x - positions[place].x) ** 2 +
    (stars[star].y - positions[place].y) ** 2;
  for (let swapped = true; swapped;) {
    swapped = false;
    for (let i = 0; i < stars.length; i++) {
      for (let j = i + 1; j < stars.length; j++) {
        if (trip(i, j) + trip(j, i) < trip(i, i) + trip(j, j) - 1e-6) {
          [positions[i], positions[j]] = [positions[j], positions[i]];
          swapped = true;
        }
      }
    }
  }

  const links = slots
    .map((group) => `M${group.map(({ x, y }) => `${x} ${y}`).join("L")}Z`)
    .join("");
  return { positions, links };
}

/** Orbits for the team picture: how many seats fit, and how far out. */
export const ORBITS = [
  { seats: 8, radius: 40 },
  { seats: 16, radius: 65 },
  { seats: 26, radius: 90 },
];

/** Fills the orbits from the inside; seats on one orbit share it evenly. */
export function seatPlaces(seats: number) {
  const places: { angle: number; radius: number }[] = [];
  ORBITS.forEach((orbit, ring) => {
    const here = Math.min(orbit.seats, seats - places.length);
    for (let i = 0; i < here; i++) {
      places.push({
        angle: round((i / here) * 360 - 90 + ring * 11),
        radius: orbit.radius,
      });
    }
  });
  return places;
}
