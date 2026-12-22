import clsx from "clsx";

import { discPoints, starPath } from "@/components/pricing/geometry";

const MOST_STARS = 300;
const RADIUS = 100;

/** How many credits one star stands for, so a large balance still fits. */
export function creditsPerStar(total: number) {
  return Math.max(1, Math.ceil(total / MOST_STARS));
}

/** The credits left as stars: monthly ones in gold, top-ups in pale blue. */
export default function CreditStars({
  monthly,
  topUp,
  className,
}: {
  monthly: number;
  topUp: number;
  className?: string;
}) {
  const per = creditsPerStar(monthly + topUp);
  const topUps = Math.ceil(topUp / per);
  const count = topUps + Math.ceil(monthly / per);
  const empty = count === 0;
  // A few credits stay a small group instead of spreading out.
  const stars = empty
    ? discPoints(40, RADIUS)
    : discPoints(count, Math.min(RADIUS, 12 * Math.sqrt(count)));
  const size = empty ? 5 : Math.max(4.5, Math.min(9, 80 / Math.sqrt(count)));
  return (
    <svg aria-hidden viewBox="-110 -110 220 220" className={className}>
      {stars.map(({ x, y }, i) => (
        <path
          key={i}
          d={starPath(size)}
          transform={`translate(${x} ${y})`}
          className={clsx(
            empty
              ? "fill-none stroke-blue-100/40"
              : i < topUps
                ? "fill-blue-100"
                : "fill-[#ffd057]",
          )}
        />
      ))}
    </svg>
  );
}
