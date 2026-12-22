import clsx from "clsx";

import { starPath } from "@/components/pricing/geometry";

const COUNT = 20;
/** One star for every five points, on a half circle from left to right. */
const STARS = Array.from({ length: COUNT }, (_, i) => {
  const angle = Math.PI * (1 - i / (COUNT - 1));
  return {
    x: Math.round(150 + 128 * Math.cos(angle)),
    y: Math.round(148 - 128 * Math.sin(angle)),
  };
});

/** The score, with the stars above it lit one after another. */
export default function ScoreArc({ score }: { score: number }) {
  const lit = Math.round((score / 100) * COUNT);
  return (
    <div className="relative mx-auto w-full max-w-[18rem]">
      <svg aria-hidden viewBox="0 0 300 165" className="w-full">
        {STARS.map(({ x, y }, i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <path
              d={starPath(i < lit ? 13 : 7)}
              style={{ animationDelay: `${150 + i * 45}ms` }}
              className={clsx(
                i < lit ? "arc-star fill-[#ffd057]" : "fill-blue-100/30",
              )}
            />
          </g>
        ))}
      </svg>
      <p className="absolute inset-x-0 bottom-0 text-center">
        <span className="block text-7xl font-medium tabular-nums leading-none tracking-[-0.04em]">
          {score}
        </span>
        <span className="mt-1 block text-blue-100/80">out of 100</span>
      </p>
    </div>
  );
}
