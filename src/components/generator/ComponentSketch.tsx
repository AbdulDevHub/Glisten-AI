import clsx from "clsx";

import { starPath } from "@/components/pricing/geometry";

type Point = [x: number, y: number];

/** Lines between stars, on a 160 by 100 grid. A closed line is a box. */
type Line = { points: Point[]; closed?: boolean };

const box = (x: number, y: number, width: number, height: number): Line => ({
  points: [
    [x, y],
    [x + width, y],
    [x + width, y + height],
    [x, y + height],
  ],
  closed: true,
});

const SKETCHES = {
  pricing: [
    box(10, 26, 38, 50),
    box(58, 12, 44, 76),
    box(112, 26, 38, 50),
    {
      points: [
        [68, 72],
        [92, 72],
      ],
    },
  ],
  signIn: [
    box(46, 8, 68, 84),
    {
      points: [
        [60, 32],
        [100, 32],
      ],
    },
    {
      points: [
        [60, 50],
        [100, 50],
      ],
    },
    {
      points: [
        [60, 72],
        [100, 72],
      ],
    },
  ],
  stats: [
    {
      points: [
        [12, 66],
        [44, 44],
        [74, 54],
        [110, 26],
        [148, 14],
      ],
    },
    {
      points: [
        [12, 88],
        [148, 88],
      ],
    },
  ],
  hero: [
    {
      points: [
        [12, 24],
        [80, 24],
      ],
    },
    {
      points: [
        [12, 42],
        [64, 42],
      ],
    },
    {
      points: [
        [12, 72],
        [44, 72],
      ],
    },
    box(100, 16, 48, 66),
  ],
} satisfies Record<string, Line[]>;

export type SketchName = keyof typeof SKETCHES;
export const sketchNames = Object.keys(SKETCHES) as SketchName[];

const pathOf = ({ points, closed }: Line) =>
  `M${points.map((point) => point.join(" ")).join("L")}${closed ? "Z" : ""}`;

/**
 * A component drawn as a constellation: stars on its corners, joined up. With
 * `drawing` it draws itself over and over, while the real one is written.
 */
export default function ComponentSketch({
  name,
  drawing = false,
  className,
}: {
  name: SketchName;
  drawing?: boolean;
  className?: string;
}) {
  const lines: Line[] = SKETCHES[name];
  return (
    <svg
      aria-hidden
      viewBox="0 0 160 100"
      className={clsx("overflow-visible", className)}
    >
      {lines.map((line, i) => {
        const delay = { animationDelay: `${i * 260}ms` };
        return (
          <g key={i}>
            <path
              d={pathOf(line)}
              pathLength={1}
              style={delay}
              className={clsx(
                "fill-none stroke-current opacity-50",
                drawing && "sketch-line",
              )}
            />
            {line.points.map(([x, y]) => (
              <g key={`${x},${y}`} transform={`translate(${x} ${y})`}>
                <path
                  d={starPath(5)}
                  style={delay}
                  className={clsx("fill-current", drawing && "sketch-star")}
                />
              </g>
            ))}
          </g>
        );
      })}
    </svg>
  );
}
