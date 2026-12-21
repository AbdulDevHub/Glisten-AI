import clsx from "clsx";

import { type Point, starPath } from "./geometry";
import { flare, useScene } from "./useScene";

/** Where every star sits when a run costs `size` credits. */
export type CreditLayout = { size: number; positions: Point[]; links: string };

/** Bright and large in the middle, scattering into small blue ones outside. */
function starLook(i: number, count: number) {
  const distance = Math.sqrt(i / count);
  // Looks random, but is the same on the server and in the browser.
  const chance = (i * 0.7548776662) % 1;
  const warmth = distance + (chance - 0.5) * 0.35;
  return {
    path: starPath(5.8 - 2.2 * distance + (chance - 0.5) * 2),
    color:
      warmth < 0.36
        ? "fill-[#fff6d8]"
        : warmth < 0.8
          ? "fill-[#ffd057]"
          : "fill-blue-200",
  };
}

/**
 * A month of Pro credits as a disc of stars, gathered into one group per run
 * of the kind that's picked.
 */
export default function CreditScene({
  layouts,
  size,
}: {
  layouts: CreditLayout[];
  size: number;
}) {
  // Every third star: enough to sparkle, and light enough for slow laptops.
  const scene = useScene((timeline) => flare(timeline, 1, 2));
  const { positions } =
    layouts.find((layout) => layout.size === size) ?? layouts[0];

  return (
    <svg
      ref={scene}
      viewBox="-100 -100 200 200"
      aria-hidden
      className="h-full w-full animate-[spin_240s_linear_infinite] overflow-visible motion-reduce:animate-none"
    >
      {layouts.map((layout) => (
        <path
          key={layout.size}
          d={layout.links}
          fill="none"
          strokeWidth="0.8"
          className={clsx(
            "stroke-yellow-100/70 transition-opacity motion-reduce:transition-none",
            layout.size === size ? "delay-500 duration-300" : "opacity-0",
          )}
        />
      ))}
      {positions.map(({ x, y }, i) => {
        const look = starLook(i, positions.length);
        return (
          <g
            key={i}
            className="transition-transform duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
            style={{ transform: `translate(${x}px, ${y}px)` }}
          >
            <path
              d={look.path}
              className={clsx(i % 3 === 0 && "spark", look.color)}
            />
          </g>
        );
      })}
    </svg>
  );
}
