import clsx from "clsx";

import Glint from "@/components/Glint";
import { dust, starPath } from "@/components/pricing/geometry";

/** The large gold ones keep to the sides, clear of the text. */
const STARS = dust(150, 1440, 460).map((star, i) => ({
  ...star,
  gold: i % 3 === 0 && (star.x < 150 || star.x > 1290),
}));

/**
 * Every page is one hour of the same starry sky. The top is always dark enough
 * for white text; the far and near hills lead down into the page's own colour.
 */
const HOURS = {
  dawn: {
    sky: "bg-[linear-gradient(#0a1038,#2b2f7c_42%,#a9587f_72%,#ffb27c_90%)]",
    far: "#5a3a78",
    near: "#241f52",
  },
  gold: {
    sky: "bg-[linear-gradient(#120f30,#46294f_42%,#a4543f_72%,#f0a850_92%)]",
    far: "#6b3140",
    near: "#2c1a37",
  },
  dusk: {
    sky: "bg-[linear-gradient(#100c33,#3b2468_42%,#96416f_70%,#ee8560_92%)]",
    far: "#5b2c62",
    near: "#241a4c",
  },
  blue: {
    sky: "bg-[linear-gradient(#070b2a,#0f2a66_48%,#2c5f98_82%,#5f9cbd)]",
    far: "#1c4a7c",
    near: "#0e2450",
  },
  night: {
    sky: "bg-[linear-gradient(#070815,#0b1c4c_50%,#1b4a72_84%,#3c8390)]",
    far: "#163f60",
    near: "#0c1f40",
  },
} as const;

export type Hour = keyof typeof HOURS;

/** The background: small stars, one bright one, and hills. */
export default function Sky({
  hour,
  star = "left-[6%] top-[30%]",
  className,
}: {
  hour: Hour;
  /** Where the bright star is; `null` leaves it out. Small screens have no room
   * for it beside the text. */
  star?: string | null;
  className?: string;
}) {
  const { sky, far, near } = HOURS[hour];
  return (
    <div
      aria-hidden
      className={clsx(
        // The gradient and the back hills stop short of the edge, where they
        // would show as a thin line.
        "absolute inset-x-0 top-0 -z-10 overflow-hidden bg-no-repeat [background-size:100%_calc(100%-4px)]",
        sky,
        className,
      )}
    >
      <svg
        viewBox="0 0 1440 460"
        preserveAspectRatio="xMidYMin slice"
        className="absolute inset-x-0 top-0 h-3/5 w-full fill-blue-50/60 [mask-image:linear-gradient(black_40%,transparent)]"
      >
        {STARS.map(({ x, y, size, gold }) => (
          <path
            key={`${x},${y}`}
            d={starPath(size * (gold ? 4 : 1.7))}
            className={gold ? "fill-[#ffe29a]" : undefined}
            transform={`translate(${x} ${y})`}
          />
        ))}
      </svg>
      {star && <Glint className={clsx("!absolute w-44 max-lg:hidden", star)} />}
      <svg
        viewBox="0 0 1440 260"
        preserveAspectRatio="none"
        className="absolute inset-x-0 -bottom-1 h-36 w-full md:h-60"
      >
        <path d="M0 96q180-84 400-26t390-22 340 6 310-48V236H0Z" fill={far} />
        <path d="M0 160q240-78 520-20t450-18 470-30V236H0Z" fill={near} />
        <path d="M0 214q280-54 560-10t460-14 420-8v78H0Z" fill="#070815" />
      </svg>
    </div>
  );
}
