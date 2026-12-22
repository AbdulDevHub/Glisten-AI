import clsx from "clsx";

import { ORBITS, seatPlaces, starPath } from "@/components/pricing/geometry";

/**
 * A team's seats as stars around a bright one: gold for members, a gold
 * outline for open invites, and a faint outline for free seats.
 */
export default function TeamOrbit({
  members,
  invites = 0,
  seats,
  className,
}: {
  members: number;
  invites?: number;
  seats: number;
  className?: string;
}) {
  const places = seatPlaces(Math.max(seats, members + invites));
  const rings = ORBITS.filter(({ radius }) =>
    places.some((place) => place.radius === radius),
  );
  const edge = (rings.at(-1)?.radius ?? ORBITS[0].radius) + 12;
  return (
    <svg
      aria-hidden
      viewBox={`${-edge} ${-edge} ${edge * 2} ${edge * 2}`}
      className={className}
    >
      {rings.map(({ radius }) => (
        <circle
          key={radius}
          r={radius}
          strokeWidth="0.6"
          className="fill-none stroke-blue-100/25"
        />
      ))}
      <path d={starPath(17)} className="fill-blue-50" />
      {places.map(({ angle, radius }, i) => (
        <path
          key={i}
          d={starPath(7.5)}
          transform={`rotate(${angle}) translate(${radius}) rotate(${-angle})`}
          strokeWidth="0.9"
          className={clsx(
            i < members
              ? "fill-[#ffd057] stroke-[#ffd057]"
              : i < members + invites
                ? "fill-[#1b2270] stroke-[#ffd057]"
                : "fill-[#1b2270] stroke-blue-100/50",
          )}
        />
      ))}
    </svg>
  );
}
