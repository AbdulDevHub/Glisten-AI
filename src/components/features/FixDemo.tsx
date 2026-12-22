"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import clsx from "clsx";
import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { useGSAP } from "@gsap/react";

import { severityStyles } from "@/components/critic/styles";
import { starPath } from "@/components/pricing/geometry";
import usePrefersReducedMotion from "@/hooks/usePrefersReducedMotion";

/** The sample really uses these classes, so each fix is the code it shows. */
const ISSUES = [
  {
    severity: "high",
    title: "Text Too Pale to Read",
    problem: "The description almost disappears into the cream background.",
    before: "text-[#d3c3ad]",
    after: "text-[#5c4632]",
  },
  {
    severity: "medium",
    title: "Two Buttons Compete",
    problem: "Both buttons are solid, so neither one is the obvious next step.",
    before: "bg-[#b04a22] text-white",
    after: "bg-transparent text-[#7a3416]",
  },
  {
    severity: "medium",
    title: "Heading Out of Line",
    problem: "The heading starts 20px to the right of everything under it.",
    before: "ml-5",
    after: "ml-0",
  },
  {
    severity: "low",
    title: "Cramped Details",
    problem: "The three details sit so close that they read as one sentence.",
    before: "gap-1",
    after: "gap-5",
  },
] as const;

const [CONTRAST, HIERARCHY, ALIGNMENT, SPACING] = [0, 1, 2, 3];
/** Milliseconds over a row before it counts, so passing over it doesn't. */
const DWELL = 90;
/** Milliseconds between two fixes when all of them are applied. */
const PAUSE = 650;

/** A made-up shop page with four flaws, which visitors can fix. */
export default function FixDemo() {
  gsap.registerPlugin(useGSAP, Flip);
  const [fixed, setFixed] = useState<readonly number[]>([]);
  const [selected, setSelected] = useState(0);
  const [running, setRunning] = useState(false);
  const sample = useRef<HTMLDivElement>(null);
  const before = useRef<Flip.FlipState | null>(null);
  const dwell = useRef<ReturnType<typeof setTimeout>>(undefined);
  const prefersReducedMotion = usePrefersReducedMotion();

  const done = fixed.length === ISSUES.length;
  const issue = ISSUES[selected];
  const isFixed = fixed.includes(selected);

  /** Remembers where things are, so they can glide to their new places. */
  function change(next: readonly number[]) {
    if (sample.current) {
      before.current = Flip.getState(
        sample.current.querySelectorAll("[data-moves]"),
      );
    }
    setFixed(next);
  }

  useGSAP(
    () => {
      if (!before.current || prefersReducedMotion) return;
      Flip.from(before.current, { duration: 0.5, ease: "expo.out" });
    },
    { scope: sample, dependencies: [fixed] },
  );

  useEffect(() => () => clearTimeout(dwell.current), []);

  function point(index: number, wait = 0) {
    clearTimeout(dwell.current);
    if (running) return;
    dwell.current = setTimeout(() => setSelected(index), wait);
  }

  function fixNext() {
    const next = ISSUES.findIndex((_, i) => !fixed.includes(i));
    setSelected(next);
    change([...fixed, next]);
    setRunning(fixed.length + 1 < ISSUES.length);
  }

  const onPause = useEffectEvent(fixNext);
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(onPause, PAUSE);
    return () => clearTimeout(timer);
  }, [running, fixed]);

  function fixAll() {
    if (running) return;
    if (done) {
      change([]);
      setSelected(0);
    } else {
      fixNext();
    }
  }

  function toggleOne() {
    if (running) return;
    change(
      isFixed ? fixed.filter((i) => i !== selected) : [...fixed, selected],
    );
  }

  const look = (index: number) =>
    fixed.includes(index) ? ISSUES[index].after : ISSUES[index].before;
  const pin = (index: number, place: string) => (
    <Pin
      index={index}
      fixed={fixed.includes(index)}
      selected={index === selected}
      onSelect={() => setSelected(index)}
      onPoint={() => point(index)}
      className={place}
    />
  );

  return (
    <div className="grid overflow-hidden rounded-3xl border border-slate-100/20 bg-[#0c0e20] shadow-[0_40px_120px_-30px_rgba(59,130,246,0.6)] lg:grid-cols-[minmax(0,1fr)_25rem]">
      <div
        ref={sample}
        aria-hidden
        className="relative grid select-none items-center gap-8 bg-[#fbf7f1] px-6 py-10 text-[#231815] sm:grid-cols-[minmax(0,1fr)_auto] sm:px-10 lg:px-12"
      >
        <div>
          <div data-moves className={clsx("relative w-fit", look(ALIGNMENT))}>
            <p className="max-w-[21rem] font-[Georgia,serif] text-4xl font-bold leading-[1.1] sm:text-5xl sm:leading-[1.1]">
              Coffee, Roasted Tuesday
            </p>
            {pin(ALIGNMENT, "-left-6 -top-9 sm:-left-8")}
          </div>
          <div className="relative mt-5 w-fit">
            <p
              className={clsx(
                "max-w-[16rem] text-lg transition-colors duration-500 motion-reduce:transition-none sm:max-w-[21rem]",
                look(CONTRAST),
              )}
            >
              Small batches from one farm at a time, packed the same afternoon.
            </p>
            {pin(CONTRAST, "-right-5 -top-7")}
          </div>
          <div className="relative mt-6 w-fit">
            <div
              className={clsx(
                "flex whitespace-nowrap text-sm font-medium sm:text-base",
                look(SPACING),
              )}
            >
              {["12 oz bag", "Whole bean", "Light roast"].map((detail) => (
                <span key={detail} data-moves>
                  {detail}
                </span>
              ))}
            </div>
            {pin(SPACING, "-right-11 -top-3")}
          </div>
          <div className="relative mt-7 flex w-fit gap-3 text-sm font-medium sm:text-base">
            <span className="rounded-full border border-[#b04a22] bg-[#b04a22] px-5 py-2.5 text-white">
              Buy a bag
            </span>
            <span
              className={clsx(
                "rounded-full border border-[#b04a22] px-5 py-2.5 transition-colors duration-500 motion-reduce:transition-none",
                look(HIERARCHY),
              )}
            >
              See all roasts
            </span>
            {pin(HIERARCHY, "-right-5 -top-5")}
          </div>
        </div>
        <CoffeeBag />
      </div>

      <div className="flex flex-col border-t border-slate-100/15 p-5 sm:p-6 lg:border-l lg:border-t-0">
        <div className="flex items-center justify-between gap-4 px-2">
          <h2 className="text-xl font-medium">Sample Critique</h2>
          <p className="tabular-nums text-slate-300" aria-live="polite">
            {fixed.length} of {ISSUES.length} fixed
          </p>
        </div>
        <ul className="mt-3">
          {ISSUES.map(({ title, severity }, i) => (
            <li key={title}>
              <button
                type="button"
                aria-pressed={i === selected}
                onClick={() => setSelected(i)}
                onPointerEnter={() => point(i, DWELL)}
                onPointerLeave={() => clearTimeout(dwell.current)}
                className={clsx(
                  "flex min-h-11 w-full items-center gap-3 rounded-xl px-2 text-left outline-none ring-yellow-300 transition-colors focus-visible:ring-2",
                  i === selected
                    ? "bg-blue-200/10 text-white"
                    : "text-slate-300 hover:text-yellow-200",
                )}
              >
                <Marker index={i} fixed={fixed.includes(i)} />
                <span className="flex-1">{title}</span>
                <span className="text-sm text-slate-400">
                  {fixed.includes(i) ? "Fixed" : severityStyles[severity].label}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-1 flex-col border-t border-slate-100/10 px-2 pt-4">
          <p className="min-h-[3rem] text-pretty text-slate-300">
            {issue.problem}
          </p>
          <code className="mt-3 block rounded-xl bg-[#070815] px-4 py-3 text-sm leading-6">
            <span
              className={clsx(
                "block",
                isFixed ? "text-slate-400 line-through" : "text-red-300",
              )}
            >
              <span className="sr-only">Before: </span>
              {issue.before}
            </span>
            <span
              className={clsx(
                "block",
                isFixed ? "text-yellow-200" : "text-slate-400",
              )}
            >
              <span className="sr-only">After: </span>
              {issue.after}
            </span>
          </code>
          <div className="mt-auto flex flex-wrap gap-3 pt-5">
            <button
              type="button"
              onClick={fixAll}
              aria-disabled={running}
              className="min-h-11 rounded-full bg-[#ffd057] px-5 font-medium text-[#070815] outline-none ring-yellow-300 ring-offset-2 ring-offset-[#0c0e20] transition-colors hover:bg-yellow-200 focus-visible:ring-2 aria-disabled:cursor-default aria-disabled:opacity-70"
            >
              {done ? "Start over" : "Fix everything"}
            </button>
            <button
              type="button"
              onClick={toggleOne}
              aria-disabled={running}
              className="min-h-11 rounded-full border border-blue-100/20 bg-blue-200/10 px-5 text-blue-200 outline-none ring-yellow-300 transition-colors hover:border-yellow-200/40 hover:text-yellow-300 focus-visible:ring-2 aria-disabled:cursor-default aria-disabled:opacity-70"
            >
              {isFixed ? "Undo this fix" : "Fix this one"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** An issue's number, or a gold star once it's fixed. */
function Marker({ index, fixed }: { index: number; fixed: boolean }) {
  return (
    <span className="relative grid size-7 shrink-0 place-items-center text-sm font-medium">
      <span
        className={clsx(
          "absolute inset-0 grid place-items-center rounded-full transition duration-300 motion-reduce:transition-none",
          severityStyles[ISSUES[index].severity].pin,
          fixed && "scale-50 opacity-0",
        )}
      >
        {index + 1}
      </span>
      <svg
        aria-hidden
        viewBox="-16 -16 32 32"
        className={clsx(
          "absolute size-9 fill-[#ffd057] stroke-[#8a5a00] transition duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
          !fixed && "-rotate-180 scale-0",
        )}
      >
        <path d={starPath(15)} vectorEffect="non-scaling-stroke" />
      </svg>
    </span>
  );
}

type PinProps = {
  index: number;
  fixed: boolean;
  selected: boolean;
  onSelect: () => void;
  onPoint: () => void;
  className: string;
};

/** A shortcut for the mouse: the list beside it does the same for everyone. */
function Pin(props: PinProps) {
  const { index, fixed, selected, onSelect, onPoint, className } = props;
  return (
    <button
      type="button"
      tabIndex={-1}
      onClick={onSelect}
      onPointerEnter={onPoint}
      className={clsx(
        "group/pin absolute z-10 grid size-11 cursor-pointer place-items-center",
        className,
      )}
    >
      <span
        className={clsx(
          "relative rounded-full transition duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover/pin:scale-125 motion-reduce:transition-none",
          selected &&
            !fixed &&
            "shadow-[0_0_0_4px_rgba(35,24,21,0.16),0_6px_16px_rgba(35,24,21,0.3)]",
        )}
      >
        {/* A ring that shows it can be pointed at. */}
        {!fixed && (
          <span
            className={clsx(
              "pin-ping absolute inset-0 rounded-full",
              severityStyles[ISSUES[index].severity].pin,
            )}
          />
        )}
        <Marker index={index} fixed={fixed} />
      </span>
    </button>
  );
}

function CoffeeBag() {
  return (
    <svg
      viewBox="0 0 180 270"
      className="hidden w-44 drop-shadow-[0_24px_24px_rgba(70,40,20,0.25)] sm:block lg:w-48"
    >
      <path d="M12 14h156l6 232q0 14-14 14H20q-14 0-14-14Z" fill="#cfae8a" />
      <path d="M12 14h156l1 30H11Z" fill="#b8936c" />
      <path
        d="M20 22v14M34 22v14M48 22v14M62 22v14M76 22v14M90 22v14M104 22v14M118 22v14M132 22v14M146 22v14M160 22v14"
        stroke="#96714d"
        strokeWidth="1.5"
      />
      <rect x="30" y="80" width="120" height="142" rx="6" fill="#fffdf9" />
      <path d={starPath(24)} transform="translate(90 120)" fill="#b04a22" />
      <g
        fill="#231815"
        textAnchor="middle"
        style={{ fontFamily: "Georgia, serif" }}
      >
        <text x="90" y="174" fontSize="15" fontWeight="700">
          Ember &amp; Oak
        </text>
        <text x="90" y="196" fontSize="12">
          Sample roast
        </text>
      </g>
    </svg>
  );
}
