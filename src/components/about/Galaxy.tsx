import clsx from "clsx";

import { discPoints, starPath } from "@/components/pricing/geometry";
import { chapters } from "@/content/about";

type Star = { x: number; y: number; size: number; chapter: number };

const ARMS = 2;
/** How far each arm winds, in turns. */
const WINDING = 0.95;
/** The course project is the core. The quiet years are the empty ring. */
const CORE = 46;
const RING = 74;
const INNER = 96;
const OUTER = 176;

/** Between 0 and 1, without a pattern, but the same every time. */
function scatter(index: number, salt: number) {
  let hash = Math.imul(index + 1, 0x9e3779b1) ^ Math.imul(salt, 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 15), 0x2c1b3c6d);
  return ((hash ^ (hash >>> 13)) >>> 0) / 2 ** 32;
}

function round(value: number) {
  return Math.round(value * 10) / 10;
}

/** One star per commit, winding outwards in the order they were made. */
function drawStars(): Star[] {
  const [first, , ...later] = chapters.map(({ commits }, chapter) =>
    Array.from({ length: commits }, () => chapter),
  );
  const core = discPoints(first.length, CORE).map((point, i) => ({
    ...point,
    size: i === 0 ? 17 : 5.5,
    chapter: 0,
  }));
  const arms = later.flat().map((chapter, i, all) => {
    const along = i / all.length;
    const drift = (scatter(i, 1) - 0.5) * 0.09;
    const angle = ((i % ARMS) / ARMS + along * WINDING + drift) * Math.PI * 2;
    const radius = INNER + along * (OUTER - INNER) + (scatter(i, 2) - 0.5) * 16;
    return {
      x: round(radius * Math.cos(angle)),
      y: round(radius * Math.sin(angle)),
      size: round(4.5 + scatter(i, 3) * 4.5),
      chapter,
    };
  });
  return [...core, ...arms];
}

const STARS = drawStars();

/** A soft band of light under each arm. */
const BANDS = Array.from({ length: ARMS }, (_, arm) => {
  const points = Array.from({ length: 25 }, (_, i) => {
    const along = i / 24;
    const angle = (arm / ARMS + along * WINDING) * Math.PI * 2;
    const radius = INNER + along * (OUTER - INNER);
    return `${round(radius * Math.cos(angle))} ${round(radius * Math.sin(angle))}`;
  });
  return `M${points.join("L")}`;
});

/**
 * The project's history as a galaxy. It grows with the story: later stars
 * wait in the dark until their `chapter`. Without a chapter, all of it shines.
 */
export default function Galaxy({
  chapter,
  className,
}: {
  chapter: number | null;
  className?: string;
}) {
  const upTo = chapter ?? chapters.length - 1;
  return (
    <div
      aria-hidden
      className={clsx("relative overflow-clip rounded-full", className)}
    >
      <div className="absolute inset-[4%] rounded-full bg-[radial-gradient(closest-side,rgba(255,208,87,0.35),rgba(59,130,246,0.32)_35%,rgba(37,99,235,0.12)_70%,transparent)]" />
      {/* All of it sways as one layer, which stays smooth. */}
      <svg
        viewBox="-205 -205 410 410"
        className="galaxy-sway relative size-full will-change-transform"
      >
        <g
          fill="none"
          strokeWidth="26"
          strokeLinecap="round"
          className={clsx(
            "stroke-blue-400 blur-[10px] transition-opacity duration-1000 motion-reduce:transition-none",
            upTo === chapters.length - 1 ? "opacity-40" : "opacity-10",
          )}
        >
          {BANDS.map((band) => (
            <path key={band} d={band} />
          ))}
        </g>
        <circle
          r={RING}
          fill="none"
          strokeWidth="1.5"
          strokeDasharray="2 9"
          strokeLinecap="round"
          className={clsx(
            "transition-[stroke] duration-700 motion-reduce:transition-none",
            chapter === 1 ? "stroke-[#ffd057]" : "stroke-blue-200/20",
          )}
        />
        {STARS.map(({ x, y, size, chapter: own }, i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <path
              d={starPath(size)}
              style={{
                transitionDelay: own <= upTo ? `${(i % 24) * 25}ms` : "",
              }}
              className={clsx(
                "transition duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
                own > upTo && "scale-50 fill-blue-200/25",
                own <= upTo && (own === 0 ? "fill-[#ffd057]" : "fill-blue-100"),
                own === chapter && own > 0 && "scale-125 !fill-yellow-100",
              )}
            />
          </g>
        ))}
      </svg>
    </div>
  );
}
