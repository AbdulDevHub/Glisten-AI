import clsx from "clsx";

import { dust, starPath } from "@/components/pricing/geometry";
import type { UseCase } from "@/content/use-cases";

type Place = readonly [x: number, y: number];
type Shape = {
  /** The same number for every shape. The first is the large gold one. */
  stars: Place[];
  /** One path, so the light can run along all of it. */
  line: string;
};

function path(points: Place[], closed = false) {
  return `M${points.map((point) => point.join(" ")).join("L")}${closed ? "Z" : ""}`;
}

/** Lifting off, for people about to launch. */
function rocket(): Shape {
  const nose: Place = [200, 26];
  const left: Place[] = [
    [172, 68],
    [162, 114],
    [162, 164],
    [172, 206],
  ];
  const fin: Place[] = [
    [124, 204],
    [128, 246],
  ];
  const mirror = (points: Place[]) =>
    points.map(([x, y]): Place => [400 - x, y]);
  const flame: Place[] = [
    [184, 236],
    [200, 272],
    [216, 236],
  ];
  const right = mirror(left);
  const sparks: Place[] = [
    [160, 276],
    [240, 276],
  ];
  return {
    stars: [
      [200, 112],
      nose,
      ...left,
      ...fin,
      ...flame,
      ...sparks,
      ...right,
      ...mirror(fin),
    ],
    line:
      path([nose, ...left, ...[...right].reverse()], true) +
      path([left[2], ...fin, left[3]]) +
      path([left[3], ...flame, right[3]]) +
      path([right[2], ...mirror(fin), right[3]]),
  };
}

/** For people with a client in every pocket. */
function briefcase(): Shape {
  const body: Place[] = [
    [86, 108],
    [160, 108],
    [240, 108],
    [314, 108],
    [314, 168],
    [314, 206],
    [314, 246],
    [257, 246],
    [200, 246],
    [143, 246],
    [86, 246],
    [86, 206],
    [86, 168],
  ];
  const handle: Place[] = [
    [160, 70],
    [200, 62],
    [240, 70],
  ];
  const clasp: Place = [200, 168];
  const belt: Place[] = [
    [143, 168],
    [257, 168],
  ];
  return {
    stars: [clasp, ...body, ...handle, ...belt],
    line:
      path(body, true) +
      path([body[1], ...handle, body[2]]) +
      path([body[12], belt[0], clasp, belt[1], body[4]]),
  };
}

/** Drawing a line, for people who are learning to. */
function pencil(): Shape {
  const slant = Math.SQRT1_2;
  /** `along` runs from the tip to the end, `across` over its width. */
  const at = (along: number, across: number): Place => [
    Math.round(104 + (along + across) * slant),
    Math.round(236 - (along - across) * slant),
  ];
  const tip = at(0, 0);
  const lengths = [44, 96, 148, 200, 224, 258];
  const top = lengths.map((along) => at(along, -25));
  const bottom = lengths.map((along) => at(along, 25));
  const middle = at(44, 0);
  const drawn: Place[] = [
    [140, 262],
    [176, 244],
    [212, 262],
    [248, 244],
    [284, 262],
  ];
  return {
    stars: [tip, ...top, ...bottom, middle, ...drawn],
    line:
      path([...drawn].reverse()) +
      `L${tip.join(" ")}` +
      path([tip, ...top, ...[...bottom].reverse()], true) +
      path([top[0], middle, bottom[0]]) +
      path([top[3], bottom[3]]) +
      path([top[4], bottom[4]]),
  };
}

const SHAPES: Record<UseCase["cover"], Shape> = {
  rocket: rocket(),
  briefcase: briefcase(),
  pencil: pencil(),
};
const COVERS = Object.keys(SHAPES) as UseCase["cover"][];
const DUST = dust(70, 400, 300);

/**
 * Who a use case is for, as a constellation. When `cover` changes, the same
 * stars glide into the new shape.
 */
export default function Constellation({
  cover,
  plain,
  className,
}: {
  cover: UseCase["cover"];
  /** Only the shape, larger, for small sizes. */
  plain?: boolean;
  className?: string;
}) {
  const { stars, line } = SHAPES[cover];
  return (
    <svg
      aria-hidden
      viewBox={plain ? "40 0 320 300" : "0 0 400 300"}
      className={className}
    >
      {!plain &&
        DUST.map(({ x, y, size }) => (
          <path
            key={`${x},${y}`}
            d={starPath(size)}
            transform={`translate(${x} ${y})`}
            className="fill-blue-100/30"
          />
        ))}
      {COVERS.map((name) => (
        <path
          key={name}
          d={SHAPES[name].line}
          fill="none"
          className={clsx(
            "stroke-blue-200/50 transition-opacity motion-reduce:transition-none",
            plain && "[stroke-width:3]",
            name === cover
              ? "delay-500 duration-500 motion-reduce:delay-0"
              : "opacity-0 duration-150",
          )}
        />
      ))}
      <path
        key={`beam-${cover}`}
        d={line}
        fill="none"
        pathLength={1}
        strokeWidth="1.8"
        strokeLinecap="round"
        className="cover-beam stroke-yellow-200 [animation-delay:0.7s]"
      />
      {stars.map(([x, y], i) => (
        <g
          key={i}
          className="transition-transform duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
          style={{
            transform: `translate(${x}px, ${y}px)`,
            transitionDelay: `${i * 12}ms`,
          }}
        >
          <path
            d={starPath((i === 0 ? 17 : 6) * (plain ? 1.9 : 1))}
            className={i === 0 ? "fill-[#ffd057]" : "fill-blue-100"}
          />
        </g>
      ))}
    </svg>
  );
}
