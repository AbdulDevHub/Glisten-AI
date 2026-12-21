import clsx from "clsx";
import type { ReactNode } from "react";

import { starPath } from "@/components/pricing/geometry";
import { checks, type CheckId } from "@/content/features";

const MOVE =
  "transition duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none";
const INK = "fill-blue-100";
const SOFT = "fill-blue-200/40";

/** Each flaw, drawn on a 240 by 130 page. Pointing at it puts it right. */
const DRAWINGS: Record<CheckId, { star: [number, number]; art: ReactNode }> = {
  spacing: {
    star: [88, 18],
    art: (
      <>
        <rect x="30" y="35" width="52" height="60" rx="8" className={INK} />
        <rect
          x="86"
          y="35"
          width="52"
          height="60"
          rx="8"
          className={clsx(SOFT, MOVE, "group-hover:translate-x-[8px]")}
        />
        <rect x="158" y="35" width="52" height="60" rx="8" className={SOFT} />
      </>
    ),
  },
  alignment: {
    star: [38, 65],
    art: (
      <>
        <path
          d="M60 14V116"
          strokeDasharray="3 5"
          className="stroke-yellow-200/70"
        />
        <rect x="60" y="24" width="120" height="16" rx="4" className={INK} />
        <rect
          x="72"
          y="57"
          width="96"
          height="16"
          rx="4"
          className={clsx(INK, MOVE, "group-hover:-translate-x-3")}
        />
        <rect x="60" y="90" width="138" height="16" rx="4" className={SOFT} />
      </>
    ),
  },
  contrast: {
    star: [204, 22],
    art: (
      <>
        <rect x="36" y="22" width="168" height="86" rx="12" className={INK} />
        <text
          x="120"
          y="81"
          textAnchor="middle"
          fontSize="46"
          fontWeight="500"
          className={clsx(MOVE, "fill-blue-200 group-hover:fill-[#12142e]")}
        >
          Read
        </text>
      </>
    ),
  },
  typography: {
    star: [212, 30],
    art: (
      // Each letter shrinks towards its own 0,0, which is on the line.
      <g fontWeight="500" className={INK}>
        <text x="32" y="92" fontSize="72">
          A
        </text>
        <g transform="translate(90 92)">
          <text
            fontSize="58"
            className={clsx(MOVE, "group-hover:scale-[0.62]")}
          >
            a
          </text>
        </g>
        <text x="136" y="92" fontSize="36">
          a
        </text>
        <g transform="translate(170 92)">
          <text
            fontSize="46"
            className={clsx(MOVE, "group-hover:scale-[0.78]")}
          >
            a
          </text>
        </g>
      </g>
    ),
  },
  hierarchy: {
    star: [204, 34],
    art: (
      <>
        <rect x="28" y="44" width="86" height="42" rx="21" className={INK} />
        <rect
          x="126"
          y="44"
          width="86"
          height="42"
          rx="21"
          className={clsx(
            MOVE,
            "fill-blue-100 stroke-blue-100 group-hover:fill-transparent",
          )}
        />
        <g strokeWidth="5" strokeLinecap="round">
          <path d="M52 65h38" className="stroke-[#12142e]" />
          <path
            d="M150 65h38"
            className={clsx(
              MOVE,
              "stroke-[#12142e] group-hover:stroke-blue-100",
            )}
          />
        </g>
      </>
    ),
  },
  accessibility: {
    star: [164, 28],
    art: (
      <>
        <circle
          cx="120"
          cy="65"
          r="44"
          strokeDasharray="3 5"
          className="fill-none stroke-yellow-200/70"
        />
        <g
          className={clsx(
            MOVE,
            "origin-center scale-[0.4] [transform-box:fill-box] group-hover:scale-100",
          )}
        >
          <circle cx="120" cy="65" r="42" className={INK} />
          <path
            d="M104 65l11 12 21-24"
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="fill-none stroke-[#12142e]"
          />
        </g>
      </>
    ),
  },
};

/** The six things the critic checks, each shown as a small flaw. */
export default function CheckGrid() {
  return (
    <ul className="mt-14 grid w-full gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-14 lg:gap-y-16">
      {checks.map(({ id, title, body }) => {
        const { star, art } = DRAWINGS[id];
        return (
          <li key={id} className="group">
            <svg
              aria-hidden
              viewBox="0 0 240 130"
              className="w-full bg-[radial-gradient(50%_50%_at_50%_50%,rgba(59,130,246,0.35),transparent)]"
            >
              {art}
              <g transform={`translate(${star.join(" ")})`}>
                <path
                  d={starPath(13)}
                  className={clsx(
                    MOVE,
                    "fill-red-400 group-hover:rotate-90 group-hover:scale-125 group-hover:fill-[#ffd057]",
                  )}
                />
              </g>
            </svg>
            <h3 className="mt-5 text-2xl font-medium">{title}</h3>
            <p className="mt-2 max-w-sm text-pretty text-slate-300">{body}</p>
          </li>
        );
      })}
    </ul>
  );
}
