import clsx from "clsx";

import { dust, starPath } from "@/components/pricing/geometry";

const DUST = dust(90, 900, 420);

/** A rounded piece of night sky: the main panel on an app page. */
export default function SkyPanel({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={clsx(
        "relative isolate overflow-hidden rounded-[2rem] bg-[linear-gradient(165deg,#0d1240,#1b2270_60%,#3a2f86)]",
        className,
      )}
    >
      <svg
        aria-hidden
        viewBox="0 0 900 420"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 -z-10 size-full fill-blue-100/25"
      >
        {DUST.map(({ x, y, size }) => (
          <path
            key={`${x},${y}`}
            d={starPath(size)}
            transform={`translate(${x} ${y})`}
          />
        ))}
      </svg>
      {children}
    </div>
  );
}
