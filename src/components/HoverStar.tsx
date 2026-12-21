import clsx from "clsx";

import { starPath } from "@/components/pricing/geometry";

/**
 * A star that turns into place when its link is hovered or focused, and stays
 * on the current page. The link needs `group`; `className` places the star.
 */
export default function HoverStar({ className }: { className: string }) {
  return (
    <svg
      aria-hidden
      viewBox="-8 -8 16 16"
      className={clsx(
        "pointer-events-none absolute -rotate-180 scale-0 fill-[#ffd057] transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:rotate-0 group-hover:scale-100 group-focus-visible:rotate-0 group-focus-visible:scale-100 group-aria-[current]:rotate-0 group-aria-[current]:scale-100 motion-reduce:transition-none",
        className,
      )}
    >
      <path d={starPath(8)} />
    </svg>
  );
}
