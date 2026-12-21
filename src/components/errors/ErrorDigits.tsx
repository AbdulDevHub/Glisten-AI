import { starPath } from "@/components/pricing/geometry";

const zeroClass = "size-[0.86em] shrink-0 overflow-visible";

/** What circles the black hole: a flat disc, seen almost from the side. */
const DISC = Array.from({ length: 64 }, (_, i) => {
  const angle = i * 2.39996;
  const radius = 62 + ((i * 0.7549) % 1) * 46;
  return {
    x: Math.round(radius * Math.cos(angle) * 10) / 10,
    y: Math.round(radius * Math.sin(angle) * 10) / 10,
    size: 2 + ((i * 0.5698) % 1) * 3,
  };
});

function Disc({ half }: { half: "back" | "front" }) {
  return (
    <g transform="rotate(-16)">
      <g clipPath={`url(#hole-${half})`}>
        <g transform="scale(1 0.3)">
          <circle
            r="84"
            fill="none"
            strokeWidth="40"
            className="stroke-[#ffd057]/25"
          />
          <g className="slow-spin">
            {DISC.map(({ x, y, size }, i) => (
              <circle
                key={i}
                cx={x}
                cy={y}
                r={size}
                className={i % 3 ? "fill-yellow-100" : "fill-[#ffd057]"}
              />
            ))}
          </g>
        </g>
      </g>
    </g>
  );
}

/** The 0 of 404: a black hole, where the page went. */
function BlackHole() {
  return (
    <svg viewBox="-110 -110 220 220" className={zeroClass}>
      <defs>
        <radialGradient id="hole-glow">
          <stop offset="0.4" stopColor="#ffd057" stopOpacity="0.55" />
          <stop offset="0.62" stopColor="#3b82f6" stopOpacity="0.28" />
          <stop offset="1" stopColor="#3b82f6" stopOpacity="0" />
        </radialGradient>
        <clipPath id="hole-back">
          <path d="M-200-200H200V0H-200Z" />
        </clipPath>
        <clipPath id="hole-front">
          <path d="M-200 0H200V200H-200Z" />
        </clipPath>
      </defs>
      <circle r="125" fill="url(#hole-glow)" />
      <Disc half="back" />
      <circle
        r="50"
        fill="#03040c"
        strokeWidth="5"
        className="stroke-yellow-100"
      />
      <Disc half="front" />
    </svg>
  );
}

const RADIUS = 74;

function onRing(degrees: number) {
  const angle = (degrees * Math.PI) / 180;
  return {
    x: Math.round(RADIUS * Math.cos(angle) * 10) / 10,
    y: Math.round(RADIUS * Math.sin(angle) * 10) / 10,
  };
}

const RING_STARS = Array.from({ length: 8 }, (_, i) => i * 45);

/**
 * A 0 of 500: a ring of stars. In the broken one a star has dropped out; it
 * goes back while "Try again" is pointed at or focused.
 */
function Ring({ broken }: { broken?: boolean }) {
  const gap = onRing(45);
  return (
    <svg viewBox="-110 -110 220 220" className={zeroClass}>
      <circle
        r={RADIUS}
        fill="none"
        strokeWidth="3"
        pathLength={360}
        strokeDasharray={broken ? "270 90" : undefined}
        strokeDashoffset={broken ? -90 : undefined}
        className="stroke-blue-200/60"
      />
      {RING_STARS.map((degrees) => {
        const { x, y } = onRing(degrees);
        return broken && degrees === 45 ? null : (
          <path
            key={degrees}
            d={starPath(17)}
            transform={`translate(${x} ${y})`}
            className="fill-blue-50"
          />
        );
      })}
      {broken && (
        <>
          <path
            d={`M${RADIUS} 0A${RADIUS} ${RADIUS} 0 0 1 0 ${RADIUS}`}
            fill="none"
            strokeWidth="3"
            className="stroke-[#ffd057] opacity-0 transition-opacity delay-200 duration-300 group-has-[button:focus-visible]:opacity-100 group-has-[button:hover]:opacity-100 motion-reduce:transition-none"
          />
          <g transform={`translate(${gap.x} ${gap.y})`}>
            <path
              d={starPath(24)}
              className="translate-x-[22px] translate-y-[52px] rotate-[24deg] fill-[#ffd057] transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] group-has-[button:focus-visible]:translate-x-0 group-has-[button:focus-visible]:translate-y-0 group-has-[button:hover]:translate-x-0 group-has-[button:hover]:translate-y-0 group-has-[button:focus-visible]:rotate-0 group-has-[button:hover]:rotate-0 motion-reduce:transition-none"
            />
          </g>
        </>
      )}
    </svg>
  );
}

/** The error's number, with its zeros drawn. */
export default function ErrorDigits({ code }: { code: "404" | "500" }) {
  return (
    <p className="flex items-center justify-center text-[clamp(7.5rem,32vw,17rem)] font-medium leading-none">
      <span className="sr-only">Error {code}</span>
      <span aria-hidden className="contents">
        {code === "404" ? (
          <>
            4<BlackHole />4
          </>
        ) : (
          <>
            5<Ring />
            <Ring broken />
          </>
        )}
      </span>
    </p>
  );
}
