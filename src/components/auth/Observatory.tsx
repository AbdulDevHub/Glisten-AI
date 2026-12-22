import clsx from "clsx";
import type { ReactNode } from "react";

import { dust, starPath } from "@/components/pricing/geometry";

/**
 * closed: nothing typed yet. open: there's an email address. searching: the
 * link is being sent. found: it's on its way.
 */
export type ObservatoryStage = "closed" | "open" | "searching" | "found";

const DOME = { x: 360, y: 560, radius: 180 };
/** Which way the telescope looks, in degrees from straight up. */
const AIM = -32;
/** How far away the star is, from the middle of the dome. */
const REACH = 345;

/** The stars that light up with each letter. Kept off the dome and the star. */
const LETTER_STARS = dust(90, 680, 440)
  .map(({ x, y, size }) => ({ x: x + 20, y: y + 205, size: size * 2.4 + 2 }))
  .filter(
    ({ x, y }) =>
      Math.hypot(x - DOME.x, y - DOME.y) > DOME.radius + 45 &&
      Math.hypot(x - 177, y - 267) > 70 &&
      y < 600,
  );

/** The rest of the sky, above and beside those. Only large screens have room. */
const SKY = dust(110, 1500, 690).map(({ x, y, size }) => ({
  x: x - 60,
  y: y - 500,
  size: size * 1.8 + 1.5,
}));

const move =
  "transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none";

const PINES = [
  { x: 40, y: 735, size: 1.1 },
  { x: 84, y: 727, size: 0.8 },
  { x: 612, y: 722, size: 0.9 },
  { x: 655, y: 733, size: 1.3 },
  { x: 706, y: 748, size: 1 },
];

/** Turns its children to look along the telescope, with "up" as outwards. */
function Aimed({ children }: { children: ReactNode }) {
  return (
    <g transform={`translate(${DOME.x} ${DOME.y}) rotate(${AIM})`}>
      {children}
    </g>
  );
}

/**
 * The sign-in picture: an observatory that opens for an email address and
 * finds a star once the link is sent. Its hill runs past both sides, so the
 * parent has to clip it.
 */
export default function Observatory({
  stage,
  letters,
  className,
}: {
  stage: ObservatoryStage;
  /** How many letters are typed; each lights a star. */
  letters: number;
  className?: string;
}) {
  const open = stage !== "closed";
  const found = stage === "found";
  return (
    <svg
      aria-hidden
      viewBox="0 200 720 600"
      className={clsx("overflow-visible", className)}
    >
      <defs>
        <radialGradient id="observatory-dawn">
          <stop stopColor="#2563eb" stopOpacity="0.5" />
          <stop offset="1" stopColor="#2563eb" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="observatory-shine">
          <stop stopColor="#ffd057" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffd057" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="observatory-dome" x1="0" x2="1">
          <stop stopColor="#dbeafe" />
          <stop offset="0.45" stopColor="#93b4ea" />
          <stop offset="1" stopColor="#33508f" />
        </linearGradient>
        <linearGradient id="observatory-wall" x1="0" x2="1">
          <stop stopColor="#7f9fd8" />
          <stop offset="1" stopColor="#22376b" />
        </linearGradient>
        <linearGradient id="observatory-beam" x1="0" y1="1" x2="0" y2="0">
          <stop stopColor="#ffd057" stopOpacity="0.5" />
          <stop offset="1" stopColor="#ffd057" stopOpacity="0.05" />
        </linearGradient>
        <clipPath id="observatory-half">
          <path
            d={`M${DOME.x - DOME.radius} ${DOME.y}a${DOME.radius} ${DOME.radius} 0 0 1 ${DOME.radius * 2} 0Z`}
          />
        </clipPath>
        {/* The slot and everything outside it, so the telescope stays in it. */}
        <clipPath id="observatory-slot">
          <path d="M-34-700H34V-46H-34Z" />
        </clipPath>
      </defs>

      <ellipse
        cx="360"
        cy="720"
        rx="900"
        ry="420"
        fill="url(#observatory-dawn)"
      />

      <g className="hidden fill-blue-100 opacity-30 lg:block">
        {SKY.map(({ x, y, size }, i) => (
          <path key={i} d={starPath(size)} transform={`translate(${x} ${y})`} />
        ))}
      </g>
      {LETTER_STARS.map(({ x, y, size }, i) => (
        <path
          key={i}
          d={starPath(size)}
          transform={`translate(${x} ${y})`}
          className={clsx(
            "transition-[fill,opacity] duration-500 motion-reduce:transition-none",
            i < letters ? "fill-[#ffd057]" : "fill-blue-100 opacity-40",
          )}
        />
      ))}

      <Aimed>
        {/* The light from the star, down to the telescope. */}
        <path
          d={`M-20-262L-3-${REACH}H3L20-262Z`}
          fill="url(#observatory-beam)"
          className={clsx(
            "transition-opacity duration-700 motion-reduce:transition-none",
            !found && "opacity-0",
          )}
        />
        <g transform={`translate(0 -${REACH}) rotate(${-AIM})`}>
          <circle
            r="120"
            fill="url(#observatory-shine)"
            className={clsx(move, found ? "delay-300" : "scale-0 opacity-0")}
          />
          <path
            d={starPath(48)}
            className={clsx(
              move,
              found
                ? "fill-[#ffd057] delay-300"
                : stage === "searching"
                  ? "searching-star fill-blue-50"
                  : "scale-[0.3] fill-blue-50",
            )}
          />
        </g>
      </Aimed>

      {/* The dome, with a slot the telescope looks out of. */}
      <g clipPath="url(#observatory-half)">
        <circle
          cx={DOME.x}
          cy={DOME.y}
          r={DOME.radius}
          fill="url(#observatory-dome)"
        />
        <g fill="none" stroke="#0c1a40" strokeOpacity="0.22" strokeWidth="2">
          <ellipse cx={DOME.x} cy={DOME.y} rx="75" ry={DOME.radius} />
          <ellipse cx={DOME.x} cy={DOME.y} rx="138" ry={DOME.radius} />
        </g>
        <Aimed>
          <path d="M-34-200H34V-46H-34Z" fill="#0a1230" />
          <path
            d="M-34-200H34V-46H-34Z"
            fill="#ffd057"
            className={clsx(
              "transition-opacity duration-700 motion-reduce:transition-none",
              open ? "opacity-30" : "opacity-0",
            )}
          />
        </Aimed>
      </g>
      <Aimed>
        <g clipPath="url(#observatory-slot)">
          <g className={clsx(move, open ? "delay-150" : "translate-y-[120px]")}>
            <path d="M-17-190H17V-40H-17Z" fill="#1c2f63" />
            <path d="M-17-190H-7V-40H-17Z" fill="#4a69ad" />
            <path d="M-23-252H23V-182H-23Z" fill="#e8effc" />
            <path d="M8-252H23V-182H8Z" fill="#a9bfe8" />
            <path d="M-27-262H27V-248H-27Z" fill="#ffd057" />
          </g>
        </g>
      </Aimed>
      <g clipPath="url(#observatory-half)">
        <Aimed>
          {/* The shutter slides round the dome to uncover the slot. */}
          <g className={clsx(move, open && "translate-x-[76px]")}>
            <path d="M-39-200H39V-40H-39Z" fill="#c3d6f7" />
            <path
              d="M-39-200V-40H39V-200M-39-90H39M-39-140H39"
              fill="none"
              stroke="#0c1a40"
              strokeOpacity="0.35"
              strokeWidth="2"
            />
          </g>
        </Aimed>
      </g>

      <path d="M196 578H524V726H196Z" fill="url(#observatory-wall)" />
      <rect
        x="168"
        y="556"
        width="384"
        height="26"
        rx="8"
        fill="url(#observatory-dome)"
      />
      {/* The windows and the door light up when somebody's in. */}
      <g
        className={clsx(
          "transition-[fill] duration-700 motion-reduce:transition-none",
          open ? "fill-[#ffd057]" : "fill-[#14224d]",
        )}
      >
        <path d="M334 726V654a26 26 0 0 1 52 0V726Z" />
        <circle cx="266" cy="642" r="17" />
        <circle cx="454" cy="642" r="17" />
      </g>

      {PINES.map(({ x, y, size }) => (
        <path
          key={x}
          d="M0-92L20-52H11L28-22H-28L-11-52H-20ZM-4-24H4V20H-4Z"
          transform={`translate(${x} ${y}) scale(${size})`}
          fill="#0a1535"
        />
      ))}
      <path
        d="M-3000 860C-1500 800-900 790-500 775C-150 762 80 712 360 710C640 708 800 760 1100 775C1600 795 2400 800 3000 830V3000H-3000Z"
        fill="#0a1535"
      />
      <path
        d="M-3000 860C-1500 800-900 790-500 775C-150 762 80 712 360 710C640 708 800 760 1100 775C1600 795 2400 800 3000 830"
        fill="none"
        stroke="#5b7fc7"
        strokeOpacity="0.45"
        strokeWidth="2"
      />
    </svg>
  );
}
