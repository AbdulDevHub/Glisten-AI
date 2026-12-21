import clsx from "clsx";

import { starPath } from "@/components/pricing/geometry";
import type { BlogPost } from "@/content/blog";

type Star = { x: number; y: number; size: number; gold?: boolean };
type Constellation = {
  /** One path, so the light can run along all of it. */
  line: string;
  stars: Star[];
  sky: string;
};

function round(value: number) {
  return Math.round(value * 10) / 10;
}

function outline(points: { x: number; y: number }[]) {
  return `M${points.map(({ x, y }) => `${x} ${y}`).join("L")}Z`;
}

/** A price tag on a string, with its hole as the bright star. */
function tag(): Constellation {
  const corners = [
    { x: 105, y: 128 },
    { x: 150, y: 76 },
    { x: 222, y: 66 },
    { x: 294, y: 56 },
    { x: 301, y: 105 },
    { x: 308, y: 154 },
    { x: 236, y: 164 },
    { x: 164, y: 174 },
  ];
  const string = [
    { x: 112, y: 88 },
    { x: 74, y: 72 },
    { x: 62, y: 100 },
    { x: 90, y: 116 },
  ];
  const hole = { x: 158, y: 124 };
  return {
    line: outline([hole, ...string]) + outline(corners),
    stars: [
      ...corners.map((corner) => ({ ...corner, size: 6 })),
      ...string.map((point) => ({ ...point, size: 4 })),
      { ...hole, size: 18, gold: true },
    ],
    sky: "bg-[radial-gradient(70%_90%_at_50%_40%,#7a4a08,#3b2207_55%,#1a0f08)]",
  };
}

/** Two loops joined in the middle, with a bright star in each. */
function loop(): Constellation {
  const points = Array.from({ length: 16 }, (_, i) => {
    const angle = ((i + 0.5) / 16) * Math.PI * 2;
    const spread = 1 + Math.sin(angle) ** 2;
    return {
      x: round(200 + (128 * Math.cos(angle)) / spread),
      y: round(120 + (180 * Math.sin(angle) * Math.cos(angle)) / spread),
    };
  });
  return {
    line: outline(points),
    stars: [
      ...points.map((point, i) => ({ ...point, size: i % 2 ? 6 : 4.5 })),
      { x: 124, y: 120, size: 20, gold: true },
      { x: 276, y: 120, size: 20 },
    ],
    sky: "bg-[radial-gradient(60%_80%_at_50%_45%,rgba(59,130,246,0.34),transparent),linear-gradient(#141735,#0a0c1e)]",
  };
}

const COVERS: Record<BlogPost["cover"], Constellation> = {
  tag: tag(),
  loop: loop(),
};

/** Faint stars, spread evenly but not in rows. The same on every render. */
const DUST = Array.from({ length: 70 }, (_, i) => ({
  x: round(((i * 0.7549) % 1) * 400),
  y: round(((i * 0.5698) % 1) * 240),
  size: 0.8 + ((i * 0.618) % 1) * 1.6,
}));

/**
 * A post's picture: its subject as a constellation. Light runs along the line
 * once, and again when the mouse enters a surrounding `group`.
 */
export default function PostCover({
  cover,
  className,
}: {
  cover: BlogPost["cover"];
  className?: string;
}) {
  const { line, stars, sky } = COVERS[cover];
  return (
    <div className={clsx("overflow-hidden", sky, className)}>
      <svg
        aria-hidden
        viewBox="0 0 400 240"
        preserveAspectRatio="xMidYMid slice"
        className="size-full"
      >
        {DUST.map(({ x, y, size }) => (
          <path
            key={`${x},${y}`}
            d={starPath(size)}
            transform={`translate(${x} ${y})`}
            className="fill-blue-100/40"
          />
        ))}
        <path
          d={line}
          fill="none"
          strokeWidth="1"
          className="stroke-blue-200/40"
        />
        <path
          d={line}
          fill="none"
          pathLength={1}
          strokeWidth="1.6"
          strokeLinecap="round"
          className="cover-beam stroke-yellow-200"
        />
        {stars.map(({ x, y, size, gold }) => (
          <path
            key={`${x},${y}`}
            d={starPath(size)}
            transform={`translate(${x} ${y})`}
            className={gold ? "fill-[#ffd057]" : "fill-blue-100"}
          />
        ))}
      </svg>
    </div>
  );
}
