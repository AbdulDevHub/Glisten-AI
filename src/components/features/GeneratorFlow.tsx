"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import Image from "next/image";

import { starPath } from "@/components/pricing/geometry";
import { waysIn, waysOut } from "@/content/features";
import { images } from "@/content/images";
import usePrefersReducedMotion from "@/hooks/usePrefersReducedMotion";

const [PREVIEW, CODE] = [0, 1];
const VIEWS = ["Preview", "Code"];

/** What happens in a run, in order, and for how many milliseconds. */
const PHASES = [
  { name: "in", time: 750 },
  { name: "code", time: 1900 },
  { name: "preview", time: 1300 },
  { name: "out", time: 900 },
  { name: "rest", time: 1400 },
] as const;
type Phase = (typeof PHASES)[number]["name"];

/** A line of light that sweeps down as a picture appears. */
const SWEEP =
  "pointer-events-none absolute inset-0 border-b-2 border-[#ffd057] bg-gradient-to-t from-yellow-200/20 to-transparent to-20%";

/**
 * What goes into the generator, what it makes, and what comes out. In sight,
 * it plays a run for each way in: light travels to the frame, the code is
 * written, the page appears, and the files come out. Pointing at a way in
 * plays that one; choosing a view stops it.
 */
export default function GeneratorFlow() {
  const [input, setInput] = useState(0);
  const [phase, setPhase] = useState<Phase>("rest");
  const [view, setView] = useState(PREVIEW);
  /** Runs still to play by themselves. */
  const [queue, setQueue] = useState(0);
  const flow = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (prefersReducedMotion || !flow.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        setInput(0);
        setPhase("in");
        setQueue(waysIn.length - 1);
      },
      { threshold: 0.5 },
    );
    observer.observe(flow.current);
    return () => observer.disconnect();
  }, [prefersReducedMotion]);

  useEffect(() => {
    if (phase === "rest" && queue === 0) return;
    const step = PHASES.findIndex(({ name }) => name === phase);
    const timer = setTimeout(() => {
      if (phase !== "rest") {
        const next = PHASES[step + 1].name;
        setPhase(next);
        if (next === "code") setView(CODE);
        if (next === "preview") setView(PREVIEW);
        return;
      }
      setQueue(queue - 1);
      setInput((input + 1) % waysIn.length);
      setPhase("in");
    }, PHASES[step].time);
    return () => clearTimeout(timer);
  }, [phase, queue, input]);

  function play(index: number) {
    if (index === input && phase !== "rest") return;
    setQueue(0);
    setInput(index);
    if (!prefersReducedMotion) setPhase("in");
  }

  function show(index: number) {
    setQueue(0);
    setPhase("rest");
    setView(index);
  }

  const written = phase !== "in";
  const built = written && view === PREVIEW;

  return (
    <div
      ref={flow}
      className="mt-14 grid w-full gap-8 lg:grid-cols-[13rem_minmax(0,1fr)_13rem] lg:gap-0"
    >
      <ul className="grid gap-6 sm:auto-cols-fr sm:grid-flow-col lg:grid-flow-row lg:gap-0">
        {waysIn.map((way, i) => (
          <Way
            key={way.title}
            {...way}
            side="in"
            lit={i === input}
            moving={i === input && phase === "in"}
            onPoint={() => play(i)}
          />
        ))}
      </ul>

      <div
        className={clsx(
          "overflow-hidden rounded-3xl border bg-[#0c0e20] transition-[border-color,box-shadow] duration-700 motion-reduce:transition-none",
          phase === "code" || phase === "preview"
            ? "border-yellow-200/60 shadow-[0_40px_120px_-30px_rgba(255,208,87,0.5)]"
            : "border-slate-100/20 shadow-[0_40px_120px_-30px_rgba(59,130,246,0.6)]",
        )}
      >
        <div className="flex items-center justify-between gap-4 p-2">
          <div role="group" aria-label="View" className="flex gap-1">
            {VIEWS.map((label, i) => (
              <button
                key={label}
                type="button"
                aria-pressed={i === view}
                onClick={() => show(i)}
                className={clsx(
                  "min-h-11 rounded-2xl px-5 outline-none ring-yellow-300 transition-colors focus-visible:ring-2",
                  i === view
                    ? "bg-blue-200/10 text-yellow-300"
                    : "text-slate-300 hover:text-yellow-200",
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <p
            key={input}
            className="flow-ask hidden truncate pr-4 text-slate-300 sm:block"
          >
            {waysIn[input].example}
          </p>
        </div>
        <div className="relative aspect-[1632/838] overflow-hidden bg-[#050816]">
          {/* The screenshots' own toolbars are cropped away. */}
          <div
            aria-hidden={view !== CODE}
            className="absolute inset-0"
            style={{
              clipPath: written ? "inset(0)" : "inset(0 0 100% 0)",
              transition:
                phase === "code" ? "clip-path 1.6s steps(16)" : "none",
            }}
          >
            <Image
              src={images.showcase.src}
              alt={images.showcase.alt}
              width={images.showcase.width}
              height={images.showcase.height}
              sizes="(min-width: 1024px) 840px, 114vw"
              className="absolute -left-[2%] -top-[17.4%] w-[114%] max-w-none"
            />
          </div>
          <div
            aria-hidden={view !== PREVIEW}
            className="absolute inset-0 transition-[clip-path] duration-1000 ease-[cubic-bezier(0.45,0,0.2,1)] motion-reduce:transition-none"
            style={{
              clipPath: built ? "inset(0)" : "inset(0 0 100% 0)",
              transitionDuration: phase === "in" ? "500ms" : undefined,
            }}
          >
            <Image
              src={images.bentoGenerate.src}
              alt={images.bentoGenerate.alt}
              width={images.bentoGenerate.width}
              height={images.bentoGenerate.height}
              sizes="(min-width: 1024px) 740px, 100vw"
              className="absolute -top-[13.2%] w-full max-w-none"
            />
          </div>
          {(phase === "code" || phase === "preview") && (
            <span
              key={phase}
              aria-hidden
              className={clsx(
                SWEEP,
                phase === "code" ? "flow-type" : "flow-sweep",
              )}
            />
          )}
        </div>
      </div>

      <ul className="grid gap-6 sm:auto-cols-fr sm:grid-flow-col lg:grid-flow-row lg:gap-0">
        {waysOut.map((way) => (
          <Way
            key={way.title}
            {...way}
            side="out"
            lit={phase === "out" || phase === "rest"}
            moving={phase === "out"}
          />
        ))}
      </ul>
    </div>
  );
}

type WayProps = {
  title: string;
  body: string;
  side: "in" | "out";
  lit: boolean;
  /** Light is running along its line. */
  moving: boolean;
  onPoint?: () => void;
};

/** A star, joined to the frame by a line on large screens. */
function Way({ title, body, side, lit, moving, onPoint }: WayProps) {
  const out = side === "out";
  return (
    <li
      onPointerEnter={onPoint}
      className={clsx(
        "relative pl-11 sm:pl-0 lg:flex lg:flex-col lg:justify-center",
        out ? "lg:pl-16" : "lg:pr-16",
      )}
    >
      <span
        aria-hidden
        className={clsx(
          "absolute top-1/2 hidden h-0.5 w-8 -translate-y-1/2 overflow-hidden bg-blue-200/25 lg:block",
          out ? "left-0" : "right-0",
        )}
      >
        {moving && (
          <span className="flow-pulse absolute inset-0 bg-gradient-to-r from-transparent via-yellow-100 to-[#ffd057]" />
        )}
      </span>
      <svg
        aria-hidden
        viewBox="-16 -16 32 32"
        className={clsx(
          "absolute left-0 top-0 size-7 transition duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none sm:static sm:mb-2 lg:absolute lg:top-1/2 lg:mb-0 lg:-translate-y-1/2",
          out ? "lg:left-6" : "lg:left-auto lg:right-6",
          lit ? "fill-[#ffd057]" : "rotate-90 scale-75 fill-blue-200/70",
          moving && "scale-125",
        )}
      >
        <path d={starPath(16)} />
      </svg>
      <h3
        className={clsx(
          "text-xl font-medium transition-colors duration-500",
          !out && lit && "text-yellow-200",
        )}
      >
        {title}
      </h3>
      <p className="mt-1 text-pretty text-slate-300">{body}</p>
    </li>
  );
}
