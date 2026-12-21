import { dust, starPath } from "@/components/pricing/geometry";
import type { LegalPage } from "@/content/legal";

type Point = [number, number];

/** Constellations in a 480 by 360 sky. The first star is the bright one. */
const SKIES: Record<LegalPage["slug"], { stars: Point[]; lines: string }> = {
  // Scales, level.
  terms: {
    stars: [
      [240, 62],
      [240, 118],
      [240, 292],
      [180, 308],
      [300, 308],
      [104, 118],
      [376, 118],
      [58, 222],
      [150, 222],
      [330, 222],
      [422, 222],
      [104, 250],
      [376, 250],
    ],
    lines:
      "M240 62V292M180 308L240 292L300 308M104 118H376M104 118L58 222L104 250L150 222ZM376 118L330 222L376 250L422 222Z",
  },
  // A shield around a star.
  privacy: {
    stars: [
      [240, 176],
      [240, 44],
      [312, 74],
      [366, 82],
      [360, 184],
      [318, 264],
      [240, 318],
      [162, 264],
      [120, 184],
      [114, 82],
      [168, 74],
    ],
    lines:
      "M240 44L312 74L366 82L360 184L318 264L240 318L162 264L120 184L114 82L168 74Z",
  },
  // A comet's path, out and back again.
  refunds: {
    stars: [
      [126, 196],
      [92, 120],
      [176, 70],
      [292, 74],
      [392, 128],
      [420, 212],
      [354, 284],
      [240, 304],
      [132, 274],
    ],
    lines:
      "M126 196C60 160 86 92 176 70C250 52 330 66 392 128C440 178 430 246 354 284C290 312 190 314 132 274C98 250 96 214 126 196",
  },
};

const DUST = dust(46, 480, 360);

/** A policy's constellation. A light runs along it when pointed at. */
export default function PolicyPicture({
  slug,
  className,
}: {
  slug: LegalPage["slug"];
  className?: string;
}) {
  const { stars, lines } = SKIES[slug];
  return (
    <svg aria-hidden viewBox="0 0 480 360" className={className}>
      {DUST.map(({ x, y, size }) => (
        <path
          key={`${x},${y}`}
          d={starPath(size + 0.6)}
          transform={`translate(${x} ${y})`}
          className="fill-blue-100/30"
        />
      ))}
      <path
        d={lines}
        strokeWidth="1.5"
        strokeLinejoin="round"
        className="fill-blue-500/10 stroke-blue-200/60"
      />
      <path
        d={lines}
        fill="none"
        pathLength={1}
        strokeWidth="2.5"
        strokeLinecap="round"
        className="cover-beam stroke-yellow-200"
      />
      {stars.map(([x, y], i) => (
        <path
          key={`${x},${y}`}
          d={starPath(i === 0 ? 30 : 10)}
          transform={`translate(${x} ${y})`}
          className={i === 0 ? "fill-[#ffd057]" : "fill-blue-100"}
        />
      ))}
    </svg>
  );
}
