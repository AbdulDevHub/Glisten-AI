import clsx from "clsx";
import type { ReactNode } from "react";

import { discPoints, starPath } from "@/components/pricing/geometry";
import type { PatchArt, Release } from "@/content/changelog";

type Look = {
  /** The cloth, the edge around it, and the thread it's sewn on with. */
  cloth: string;
  edge: string;
  art: ReactNode;
};

function Star({
  x = 0,
  y = 0,
  size,
  className = "fill-[#ffd057]",
}: {
  x?: number;
  y?: number;
  size: number;
  className?: string;
}) {
  return (
    <path
      d={starPath(size)}
      transform={`translate(${x} ${y})`}
      className={className}
    />
  );
}

const pale = "fill-blue-50";

/** Drawn around 0,0, within about 58 units. */
const LOOKS: Record<PatchArt, Look> = {
  moon: {
    cloth: "#2b1f63",
    edge: "#b9a5ff",
    art: (
      <>
        <path
          d="M14-44A44 44 0 1 0 40 26A36 36 0 1 1 14-44Z"
          className="fill-blue-50"
        />
        <Star x={22} y={-8} size={17} />
        <Star x={46} y={-30} size={7} className={pale} />
      </>
    ),
  },
  comet: {
    cloth: "#0b4a5c",
    edge: "#7fe3f5",
    art: (
      <>
        <path
          d="M-52 40L8-16M-54 14L-8-14M-26 50L14 10"
          strokeWidth="7"
          strokeLinecap="round"
          className="stroke-cyan-200"
        />
        <Star x={24} y={-24} size={34} />
      </>
    ),
  },
  orbits: {
    cloth: "#123c86",
    edge: "#8fbaff",
    art: (
      <>
        <g fill="none" strokeWidth="2.5" className="stroke-blue-200/70">
          <circle r="28" />
          <circle r="50" />
        </g>
        <Star size={18} />
        {[20, 140, 260].map((angle) => (
          <circle
            key={angle}
            r="7"
            transform={`rotate(${angle}) translate(28)`}
            className={pale}
          />
        ))}
        {[70, 160, 215, 320].map((angle) => (
          <circle
            key={angle}
            r="8"
            transform={`rotate(${angle}) translate(50)`}
            className="fill-blue-300"
          />
        ))}
      </>
    ),
  },
  credits: {
    cloth: "#6b430b",
    edge: "#ffd057",
    art: discPoints(26, 52).map(({ x, y }, i) => (
      <Star
        key={i}
        x={x}
        y={y}
        size={i === 0 ? 14 : 9}
        className={i === 0 ? pale : "fill-[#ffd057]"}
      />
    )),
  },
  code: {
    cloth: "#0f5742",
    edge: "#7eeabf",
    art: (
      <>
        <path
          d="M-30-30L-56 0L-30 30M30-30L56 0L30 30"
          fill="none"
          strokeWidth="9"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="stroke-emerald-100"
        />
        <Star size={24} />
      </>
    ),
  },
  lens: {
    cloth: "#7a2233",
    edge: "#ff9d9d",
    art: (
      <>
        <path
          d="M20 20L46 46"
          strokeWidth="13"
          strokeLinecap="round"
          className="stroke-rose-100"
        />
        <circle
          cx="-8"
          cy="-8"
          r="36"
          strokeWidth="8"
          className="fill-[#4a1020] stroke-rose-100"
        />
        <Star x={-8} y={-8} size={22} />
      </>
    ),
  },
  key: {
    cloth: "#5a2570",
    edge: "#e8a8ff",
    art: (
      <g transform="rotate(-40)">
        <path
          d="M0 0H52M36 0V18M50 0V14"
          strokeWidth="9"
          strokeLinecap="round"
          className="stroke-fuchsia-100"
        />
        <circle
          cx="-24"
          r="24"
          strokeWidth="9"
          className="fill-[#3a1449] stroke-fuchsia-100"
        />
        <Star x={-24} size={13} />
      </g>
    ),
  },
  planet: {
    cloth: "#1b2a5e",
    edge: "#c3d2ff",
    art: (
      <g transform="rotate(-18)">
        <circle r="31" className="fill-blue-400" />
        <path
          d="M-30-8H29M-30 9H29"
          strokeWidth="5"
          className="stroke-blue-300"
        />
        {/* The ring passes in front of the planet, not behind it. */}
        <path
          d="M-29-9C-70 4-62 20 0 16S70-8 29-11"
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          className="stroke-[#ffd057]"
        />
        <Star x={40} y={-38} size={9} className={pale} />
        <Star x={-44} y={-28} size={6} className={pale} />
      </g>
    ),
  },
};

/** A release's mission patch: stitched cloth, a drawing, and its name around it. */
export default function Patch({
  release: { slug, patch },
  named,
  className,
}: {
  release: Release;
  /** Runs the name around the edge. Only readable at larger sizes. */
  named?: boolean;
  className?: string;
}) {
  const { cloth, edge, art } = LOOKS[patch.art];
  const arc = `patch-${slug}`;
  return (
    <svg
      aria-hidden
      viewBox="-104 -104 208 208"
      className={clsx("overflow-visible", className)}
    >
      <circle r="100" fill={edge} />
      {/* The thread that holds it on. */}
      <circle
        r="95"
        fill="none"
        stroke="#070815"
        strokeOpacity="0.45"
        strokeWidth="3"
        strokeDasharray="7 5"
        className="patch-thread"
      />
      <circle r="89" fill={cloth} />
      {/* Rows of fine stitches, so the cloth isn't flat. */}
      <circle
        r="44"
        fill="none"
        stroke="#fff"
        strokeOpacity="0.05"
        strokeWidth="88"
        strokeDasharray="1.5 3"
      />
      {named ? (
        <>
          <circle
            r="63"
            fill="none"
            stroke={edge}
            strokeWidth="2"
            strokeDasharray="5 4"
          />
          <path id={arc} d="M-70 0A70 70 0 0 1 70 0" fill="none" />
          <text
            fill={edge}
            textAnchor="middle"
            className="text-[17px] font-medium tracking-wide"
          >
            <textPath href={`#${arc}`} startOffset="50%">
              {patch.label}
            </textPath>
          </text>
          {[-40, -20, 0, 20, 40].map((angle) => (
            <path
              key={angle}
              d={starPath(angle === 0 ? 8 : 5.5)}
              transform={`rotate(${angle}) translate(0 76)`}
              fill={edge}
            />
          ))}
          <g transform="scale(0.82)">{art}</g>
        </>
      ) : (
        <g transform="scale(1.2)">{art}</g>
      )}
    </svg>
  );
}
