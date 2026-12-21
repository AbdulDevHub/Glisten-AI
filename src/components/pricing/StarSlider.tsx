import clsx from "clsx";
import type { CSSProperties } from "react";

import { starPath } from "./geometry";

const MARKS = Array.from({ length: 11 }, (_, i) => i / 10);

/** Half the handle, which is how close it gets to either end. */
const EDGE = "1rem";

function along(part: number) {
  return `calc(${EDGE} + (100% - 2 * ${EDGE}) * ${part})`;
}

type StarSliderProps = {
  label: string;
  /** What a screen reader says instead of the plain number. */
  valueText?: string;
  min?: number;
  max: number;
  value: number;
  onChange: (value: number) => void;
  className?: string;
};

/**
 * A star that rolls along a string of stars and lights the ones it passes.
 * The browser's own slider lies invisibly on top, so the mouse, touch, keyboard
 * and screen readers all work as usual (`.star-slider` in globals.css).
 */
export default function StarSlider({
  label,
  valueText,
  min = 0,
  max,
  value,
  onChange,
  className = "h-11",
}: StarSliderProps) {
  const part = (value - min) / (max - min);

  return (
    <span className={clsx("relative -mx-2.5 block", className)}>
      <input
        type="range"
        aria-label={label}
        aria-valuetext={valueText}
        min={min}
        max={max}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="star-slider peer absolute inset-0 z-10 m-0 size-full cursor-grab opacity-0 active:cursor-grabbing"
      />
      <span
        aria-hidden
        className="absolute inset-x-4 top-1/2 h-px -translate-y-1/2 bg-slate-100/25"
      />
      <span
        aria-hidden
        style={{ width: `calc((100% - 2 * ${EDGE}) * ${part})` }}
        className="absolute left-4 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-gradient-to-r from-[#ffd057]/20 to-[#ffd057]"
      />
      {MARKS.map((mark) => (
        <svg
          key={mark}
          aria-hidden
          viewBox="-8 -8 16 16"
          style={{ left: along(mark) }}
          className={clsx(
            "absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 transition-colors duration-200 motion-reduce:transition-none",
            mark <= part ? "fill-[#ffd057]" : "fill-slate-500",
          )}
        >
          <path d={starPath(8)} />
        </svg>
      ))}
      <span
        aria-hidden
        style={{ left: along(part), "--roll": `${part}turn` } as CSSProperties}
        className="absolute top-1/2 grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[radial-gradient(closest-side,rgba(255,208,87,0.45),transparent)] ring-yellow-300 transition-transform duration-200 peer-hover:scale-125 peer-focus-visible:ring-2 peer-active:scale-110 motion-reduce:transition-none"
      >
        <svg
          viewBox="-16 -16 32 32"
          className="size-8 rotate-[var(--roll)] fill-[#ffd057] motion-reduce:rotate-0"
        >
          <path d={starPath(16)} />
        </svg>
      </span>
    </span>
  );
}
