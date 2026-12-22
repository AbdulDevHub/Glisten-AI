"use client";

import { starPath } from "./geometry";
import { flare, useScene } from "./useScene";

export type Provider = "claude" | "openai" | "gemini";

/** Each provider's key is cut differently: how long its three teeth are. */
const TEETH: Record<Provider, number[]> = {
  claude: [24, 14, 30],
  openai: [14, 30, 20],
  gemini: [30, 18, 12],
};
const TOOTH_X = [48, 68, 88];

/** The bow is the logo's hexagon; its right corner carries the shaft. */
const BOW = Array.from({ length: 6 }, (_, i) => {
  const angle = (i / 6) * Math.PI * 2;
  return {
    x: Math.round((-52 + 38 * Math.cos(angle)) * 100) / 100,
    y: Math.round(38 * Math.sin(angle) * 100) / 100,
  };
});
const OUTLINE = `M${BOW.map(({ x, y }) => `${x} ${y}`).join("L")}ZH88`;
const MOVE =
  "transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none";

/** A constellation shaped like a key. */
export default function KeyScene({ provider }: { provider: Provider }) {
  const scene = useScene((timeline) => {
    timeline.fromTo(
      ".beam",
      { strokeDashoffset: 0.2 },
      { strokeDashoffset: -1, duration: 1.4, ease: "power1.inOut" },
      0,
    );
    flare(timeline, 0.9);
  });

  return (
    <svg
      ref={scene}
      viewBox="-100 -74 200 148"
      aria-hidden
      className="h-full w-full overflow-visible"
    >
      <g transform="rotate(-24) translate(-6 -4)">
        <path
          d={OUTLINE}
          fill="none"
          className="stroke-blue-200/40"
          strokeWidth="1"
        />
        <path
          d={OUTLINE}
          fill="none"
          pathLength={1}
          strokeDasharray="0.2 2"
          strokeDashoffset="0.2"
          className="beam stroke-yellow-200"
          strokeWidth="1.5"
        />
        <path d={starPath(20)} transform="translate(-52 0)" fill="#ffd057" />
        {BOW.map(({ x, y }) => (
          <g key={`${x},${y}`} transform={`translate(${x} ${y})`}>
            <path d={starPath(6)} className="spark fill-blue-100" />
          </g>
        ))}
        {TOOTH_X.map((x, i) => {
          const length = TEETH[provider][i];
          return (
            <g key={x} transform={`translate(${x} 0)`}>
              <line
                y2="1"
                vectorEffect="non-scaling-stroke"
                strokeWidth="1.3"
                className={`stroke-blue-200/40 ${MOVE}`}
                style={{ transform: `scaleY(${length})` }}
              />
              <path d={starPath(5)} className="spark fill-blue-100" />
              <g
                className={MOVE}
                style={{ transform: `translateY(${length}px)` }}
              >
                <path d={starPath(6)} className="spark fill-yellow-200" />
              </g>
            </g>
          );
        })}
      </g>
    </svg>
  );
}
