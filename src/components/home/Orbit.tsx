"use client";

import clsx from "clsx";
import Image from "next/image";
import { useEffect, useState } from "react";

import { starPath } from "@/components/pricing/geometry";
import type { LoopStep } from "@/content/home";
import usePrefersReducedMotion from "@/hooks/usePrefersReducedMotion";

/** Milliseconds each step stays at the front while it plays by itself. */
const STAY = 4200;

const EASE =
  "duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none";

/** Where a card goes, by how far it is from the front step. */
const PLACES = [
  "z-30 translate-x-[-50%] translate-y-[10%] scale-100 opacity-100",
  "z-10 translate-x-[-4%] translate-y-[-8%] scale-[0.6] opacity-60 hover:opacity-90",
  "z-10 translate-x-[-96%] translate-y-[-8%] scale-[0.6] opacity-60 hover:opacity-90",
];

/**
 * Glisten's loop as three real screens on an orbit: review, fix, ship. The
 * front one is the current step. It turns once by itself, unless you point at
 * it or reach it with the keyboard, then waits for you.
 */
export default function Orbit({ steps }: { steps: LoopStep[] }) {
  const [active, setActive] = useState(0);
  const [turns, setTurns] = useState(0);
  const prefersReducedMotion = usePrefersReducedMotion();
  const playing = !prefersReducedMotion && turns < steps.length;

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      setActive((turns + 1) % steps.length);
      setTurns(turns + 1);
    }, STAY);
    return () => clearTimeout(timer);
  }, [playing, turns, steps.length]);

  function choose(index: number) {
    setActive(index);
    setTurns(steps.length);
  }

  const place = (index: number) =>
    (index - active + steps.length) % steps.length;

  // Pointing at it or moving into it with the keyboard stops it turning.
  const stop = () => setTurns(steps.length);

  return (
    <div className="w-full" onPointerEnter={stop} onFocus={stop}>
      <div className="relative mx-auto aspect-[16/10] w-full max-w-5xl sm:aspect-[16/9]">
        <div
          aria-hidden
          className="absolute inset-x-[10%] bottom-0 top-[20%] -z-10 rounded-full bg-[radial-gradient(closest-side,rgba(37,99,235,0.45),transparent)]"
        />
        <svg
          aria-hidden
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full overflow-visible"
        >
          <ellipse
            cx="50"
            cy="67"
            rx="36"
            ry="21"
            fill="none"
            strokeWidth="1.5"
            strokeDasharray="3 6"
            vectorEffect="non-scaling-stroke"
            className="stroke-blue-200/40"
          />
        </svg>
        {/* Where the front step stands on the ring. */}
        <svg
          aria-hidden
          viewBox="-12 -12 24 24"
          className="absolute left-1/2 top-[88%] z-40 size-7 -translate-x-1/2 -translate-y-1/2 fill-[#ffd057]"
        >
          <path d={starPath(12)} />
        </svg>
        {steps.map(({ title, image }, i) => {
          const where = place(i);
          return (
            <button
              key={title}
              type="button"
              tabIndex={where === 0 ? -1 : 0}
              aria-label={`Show step ${i + 1}: ${title}`}
              aria-hidden={where === 0}
              onClick={() => choose(i)}
              className={clsx(
                "absolute left-1/2 top-[6%] w-[68%] origin-top rounded-xl outline-none ring-yellow-300 ring-offset-4 ring-offset-[#070815] transition-[transform,opacity] focus-visible:ring-2 sm:w-[60%]",
                EASE,
                PLACES[where],
                where === 0 && "pointer-events-none",
              )}
            >
              <span className="block overflow-hidden rounded-xl border border-slate-100/20 bg-[#0c0e20] p-1.5 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)] sm:p-2">
                <Image
                  src={image.src}
                  alt={where === 0 ? image.alt : ""}
                  width={image.width}
                  height={image.height}
                  priority={i === 0}
                  sizes="(min-width: 1024px) 620px, 70vw"
                  className="aspect-[1.85] w-full rounded-lg object-cover object-top"
                />
              </span>
            </button>
          );
        })}
      </div>

      <ol className="mx-auto mt-6 grid max-w-4xl gap-3 sm:mt-10 sm:grid-cols-3">
        {steps.map(({ title, body }, i) => (
          <li key={title}>
            <button
              type="button"
              aria-pressed={i === active}
              onClick={() => choose(i)}
              className={clsx(
                "size-full rounded-2xl border p-4 text-left outline-none ring-yellow-300 transition-[border-color,background-color,box-shadow] duration-300 focus-visible:ring-2 motion-reduce:transition-none sm:p-5",
                i === active
                  ? "border-yellow-200/60 bg-[#12142e] shadow-[0_18px_50px_-20px_rgba(255,208,87,0.55)]"
                  : "border-slate-100/15 bg-[#0c0e20]/70 hover:border-slate-100/40",
              )}
            >
              <span
                className={clsx(
                  "flex items-center gap-3 text-xl font-medium transition-colors sm:text-2xl",
                  i === active && "text-[#ffd057]",
                )}
              >
                <span
                  className={clsx(
                    "grid size-8 shrink-0 place-items-center rounded-full text-base transition-colors",
                    i === active
                      ? "bg-[#ffd057] text-slate-950"
                      : "bg-slate-100/10 text-slate-200",
                  )}
                >
                  {i + 1}
                </span>
                {title}
              </span>
              <span className="mt-2 block text-pretty text-slate-300">
                {body}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
