import clsx from "clsx";

import { TEAM } from "@/lib/billing/costs";

import { ORBITS, seatPlaces, starPath } from "./geometry";
import { flare, useScene } from "./useScene";

const MOVE =
  "transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none";
const SEATS = Array.from({ length: TEAM.maxSeats }, (_, i) => i);

/** Every seat sends its credits to the one pool in the middle. */
export default function TeamScene({ seats }: { seats: number }) {
  const scene = useScene((timeline) => {
    timeline.fromTo(
      ".pulse",
      {
        attr: { cx: (_: number, dot: SVGElement) => Number(dot.dataset.from) },
        opacity: 1,
      },
      {
        attr: { cx: 0 },
        duration: 0.9,
        ease: "power2.in",
        immediateRender: false,
        stagger: { amount: 0.8 },
      },
      0,
    );
    timeline.set(".pulse", { opacity: 0 });
    flare(timeline, 0);
  });
  const places = seatPlaces(seats);

  return (
    <svg
      ref={scene}
      viewBox="-96 -96 192 192"
      aria-hidden
      className="h-full w-full overflow-visible"
    >
      {ORBITS.map(({ radius }) => (
        <circle
          key={radius}
          r={radius}
          fill="none"
          strokeWidth="0.7"
          className="stroke-blue-200/20"
        />
      ))}
      {SEATS.map((seat) => {
        const place = places[seat];
        const { angle, radius } = place ?? { angle: -90, radius: 0 };
        return (
          <g
            key={seat}
            className={clsx(
              "transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
              !place && "opacity-0",
            )}
            style={{ transform: `rotate(${angle}deg)` }}
          >
            <line
              x2="1"
              vectorEffect="non-scaling-stroke"
              className={clsx("stroke-blue-200/30", MOVE)}
              style={{ transform: `scaleX(${radius})` }}
            />
            <g
              className={MOVE}
              style={{ transform: `translateX(${radius}px)` }}
            >
              <circle r="4.5" className="fill-blue-200" />
            </g>
            <circle
              cx="0"
              r="2.5"
              data-from={radius}
              className="pulse fill-yellow-200 opacity-0"
            />
          </g>
        );
      })}
      <g
        className={MOVE}
        style={{
          transform: `scale(${0.7 + 0.5 * Math.sqrt(seats / TEAM.maxSeats)})`,
        }}
      >
        <path d={starPath(26)} className="spark fill-[#ffd057]" />
      </g>
    </svg>
  );
}
