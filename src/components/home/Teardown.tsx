"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import Link from "next/link";

import { severityStyles } from "@/components/critic/styles";
import { endings, flaws, hero } from "@/content/home";

import SamplePage, { PAGE, Pin } from "./SamplePage";

/** Where the camera is: see `.sample-camera` in globals.css. */
type Shot = Record<
  "rx" | "ry" | "rz" | "zoom" | "x" | "y" | "fx" | "fy" | "spread",
  number
>;

const CENTER = { fx: PAGE.width / 2, fy: PAGE.height / 2 };

/** One shot per flaw, then the whole page, then its back. */
const WIDE: Shot[] = [
  {
    rx: 26,
    ry: 24,
    rz: -6,
    zoom: 0.94,
    x: -17,
    y: 2,
    fx: 500,
    fy: 310,
    spread: 0.55,
  },
  {
    rx: 10,
    ry: -24,
    rz: 3,
    zoom: 1.02,
    x: -21,
    y: 0,
    fx: 310,
    fy: 290,
    spread: 0.45,
  },
  {
    rx: -16,
    ry: 24,
    rz: -3,
    zoom: 1.12,
    x: -21,
    y: 0,
    fx: 310,
    fy: 320,
    spread: 0.45,
  },
  {
    rx: -20,
    ry: -20,
    rz: 3,
    zoom: 1.12,
    x: -21,
    y: 0,
    fx: 310,
    fy: 370,
    spread: 0.45,
  },
  { rx: 0, ry: 0, rz: 0, zoom: 0.96, x: -18, y: 0, ...CENTER, spread: 0 },
  { rx: 0, ry: 180, rz: 0, zoom: 0.96, x: -18, y: 0, ...CENTER, spread: 0 },
];
/** Below `lg` the words are under the page instead of beside it. */
const NARROW: Shot[] = [
  {
    rx: 28,
    ry: 20,
    rz: -6,
    zoom: 1.15,
    x: 0,
    y: -17,
    fx: 420,
    fy: 310,
    spread: 0.5,
  },
  {
    rx: 18,
    ry: -20,
    rz: 3,
    zoom: 1.65,
    x: 0,
    y: -17,
    fx: 280,
    fy: 240,
    spread: 0.4,
  },
  {
    rx: -14,
    ry: 18,
    rz: -2,
    zoom: 1.75,
    x: 0,
    y: -17,
    fx: 260,
    fy: 380,
    spread: 0.4,
  },
  {
    rx: -18,
    ry: -16,
    rz: 3,
    zoom: 1.6,
    x: 0,
    y: -17,
    fx: 260,
    fy: 480,
    spread: 0.4,
  },
  { rx: 0, ry: 0, rz: 0, zoom: 0.94, x: 0, y: -11, ...CENTER, spread: 0 },
  {
    rx: 0,
    ry: 180,
    rz: 0,
    zoom: 1.4,
    x: 0,
    y: -11,
    fx: 620,
    fy: 320,
    spread: 0,
  },
];

/** How long one stop lasts, and when in it things happen. No real unit. */
const STOP = { length: 1.7, travel: 0.9, words: 0.5, fix: 0.95, fixFor: 0.5 };
const STOPS = flaws.length + endings.length;
const TOTAL = STOPS * STOP.length;

const variables = (values: Partial<Record<string, number>>) =>
  Object.fromEntries(
    Object.entries(values).map(([name, value]) => [`--${name}`, value]),
  );

/**
 * The homepage's opening. A sample page floats in pieces; scrolling moves a
 * camera around it, fixes one flaw per stop, puts the page back together and
 * turns it over to show its code. With reduced motion it's a plain list.
 */
export default function Teardown() {
  gsap.registerPlugin(useGSAP, ScrollTrigger);
  const section = useRef<HTMLElement>(null);
  const tilt = useRef<HTMLDivElement>(null);
  const dragFrom = useRef<{ x: number; y: number } | null>(null);

  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add(
        {
          wide: "(min-width: 1024px)",
          moves:
            "(prefers-reduced-motion: no-preference) and (min-height: 600px)",
        },
        ({ conditions }) => {
          if (!conditions?.moves) return;
          const shots = conditions.wide ? WIDE : NARROW;
          const timeline = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: section.current,
              start: "top top",
              end: "bottom bottom",
              scrub: 0.6,
            },
          });
          timeline
            .to("[data-hero]", { autoAlpha: 0, y: -60, duration: 0.4 }, 0)
            .to("[data-rail]", { autoAlpha: 1, duration: 0.3 }, STOP.words)
            .to("[data-stage]", { "--edge": 55, duration: 0.6 }, 0.3)
            .to(
              "[data-stage]",
              { "--edge": 100, duration: 0.6 },
              flaws.length * STOP.length,
            );

          shots.forEach((shot, i) => {
            const start = i * STOP.length;
            timeline
              .to(
                "[data-camera]",
                {
                  ...variables(shot),
                  duration: STOP.travel,
                  ease: "power2.inOut",
                },
                start,
              )
              .fromTo(
                `[data-stop="${i}"]`,
                { opacity: 0, y: 40 },
                { opacity: 1, y: 0, duration: 0.35, ease: "power2.out" },
                start + STOP.words,
              );
            if (i < STOPS - 1) {
              timeline.to(
                `[data-stop="${i}"]`,
                { opacity: 0, y: -40, duration: 0.3, ease: "power2.in" },
                start + STOP.length - 0.05,
              );
            }
            if (i >= flaws.length) return;
            const piece = `[data-camera] [data-flaw="${i}"]`;
            timeline
              .to(
                piece,
                { "--lift": 45, duration: STOP.travel, ease: "power2.inOut" },
                start,
              )
              .to(
                `[data-flaw="${i}"]`,
                {
                  "--fixed": 1,
                  duration: STOP.fixFor,
                  ease: "power1.inOut",
                },
                start + STOP.fix,
              )
              .to(
                piece,
                { "--lift": 0, duration: STOP.travel, ease: "power2.inOut" },
                start + STOP.length,
              );
          });
          timeline.set({}, {}, TOTAL);
        },
      );
    },
    { scope: section },
  );

  /** The page leans towards the mouse, and further while it's dragged. */
  function lean(event: React.PointerEvent) {
    if (
      event.pointerType !== "mouse" ||
      !window.matchMedia("(prefers-reduced-motion: no-preference)").matches
    )
      return;
    const from = dragFrom.current;
    const x = from
      ? (event.clientX - from.x) / 9
      : (event.clientX / window.innerWidth - 0.5) * 8;
    const y = from
      ? (event.clientY - from.y) / 9
      : (event.clientY / window.innerHeight - 0.5) * 6;
    const limit = gsap.utils.clamp(-32, 32);
    gsap.to(tilt.current, {
      rotationY: limit(x),
      rotationX: limit(-y),
      duration: from ? 0.25 : 0.9,
      ease: "power3.out",
      overwrite: true,
    });
  }

  function grab(event: React.PointerEvent) {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    dragFrom.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function release() {
    if (!dragFrom.current) return;
    dragFrom.current = null;
    gsap.to(tilt.current, {
      rotationY: 0,
      rotationX: 0,
      duration: 1.1,
      ease: "power3.out",
      overwrite: true,
    });
  }

  /** Scrolls to the moment a flaw has just been fixed. */
  function goTo(index: number) {
    const element = section.current;
    if (!element) return;
    const moment = index * STOP.length + STOP.fix + STOP.fixFor + 0.1;
    const room = element.offsetHeight - window.innerHeight;
    window.scrollTo({
      top:
        element.getBoundingClientRect().top +
        window.scrollY +
        (moment / TOTAL) * room,
      behavior: "smooth",
    });
  }

  return (
    <section
      ref={section}
      onPointerMove={lean}
      className="relative -mt-24 story:h-[640vh]"
    >
      <div className="overflow-hidden story:sticky story:top-0 story:h-[100svh]">
        <div className="relative min-h-[100svh] story:h-full">
          <div
            aria-hidden
            className="absolute inset-0 bg-[radial-gradient(60%_55%_at_60%_60%,rgba(37,99,235,0.42),transparent)] [mask-image:linear-gradient(black_70%,transparent)]"
          />
          <div
            data-stage
            onPointerDown={grab}
            onPointerUp={release}
            onPointerCancel={release}
            className="sample-stage absolute inset-0 cursor-grab [perspective:1700px] active:cursor-grabbing max-lg:[@media(max-height:599.98px)]:hidden"
          >
            <div
              ref={tilt}
              className="absolute inset-0 [transform-style:preserve-3d]"
            >
              <div
                data-camera
                className="sample-camera sample-open sm:[--fit:0.66] lg:[--fit:0.58] lg:[--x:23] lg:[--y:7] lg:[--zoom:0.92] xl:[--fit:0.76] min-[1440px]:[--fit:0.88] min-[1440px]:[--x:20.5] 2xl:[--fit:1]"
              >
                <SamplePage />
              </div>
            </div>
          </div>

          <div className="pointer-events-none px-4 story:absolute story:inset-0 still:relative md:px-6">
            <div className="mx-auto flex h-full max-w-6xl items-start pt-28 still:min-h-[100svh] lg:items-center lg:pt-16">
              <div
                data-hero
                className="mx-auto max-w-xl text-center lg:mx-0 lg:max-w-[33rem] lg:text-left"
              >
                <h1 className="text-balance text-[clamp(3rem,12.5vw,4.5rem)] font-medium leading-[0.98] tracking-[-0.035em] lg:max-w-[5.6em] lg:text-[clamp(4rem,6.4vw,6.25rem)]">
                  {hero.heading}
                </h1>
                <p className="mx-auto mt-5 max-w-md text-pretty text-lg text-slate-200 lg:mx-0 lg:mt-7 lg:max-w-[22rem] xl:max-w-[26rem] xl:text-xl">
                  {hero.body}
                </p>
                <div className="pointer-events-auto mt-6 flex w-fit flex-wrap justify-center gap-3 max-lg:mx-auto lg:mt-9 lg:justify-start">
                  <Link
                    href={hero.primary.href}
                    className="inline-flex min-h-12 items-center rounded-full bg-[#ffd057] px-6 text-lg font-medium text-slate-950 outline-none ring-yellow-300 ring-offset-2 ring-offset-[#070815] transition-colors hover:bg-yellow-200 focus-visible:ring-2"
                  >
                    {hero.primary.label}
                  </Link>
                  <Link
                    href={hero.secondary.href}
                    className="inline-flex min-h-12 items-center rounded-full border border-blue-100/25 bg-[#0c0e20] px-6 text-lg text-blue-200 outline-none ring-yellow-300 transition-colors hover:border-yellow-200/40 hover:text-yellow-300 focus-visible:ring-2"
                  >
                    {hero.secondary.label}
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="pointer-events-none inset-0 px-4 story:absolute md:px-6">
          {/* Keeps the words readable over the page on small screens. */}
          <div
            aria-hidden
            data-rail
            className="invisible absolute inset-x-0 bottom-0 h-[52%] bg-gradient-to-t from-[#070815] from-70% to-transparent opacity-0 still:hidden lg:hidden"
          />
          <div className="relative mx-auto h-full max-w-6xl">
            <ol className="still:grid still:gap-12 still:py-16 still:md:grid-cols-2">
              {flaws.map(({ title, problem, severity, before, after }, i) => (
                <li key={title} data-stop={i} className={STOP_CLASS}>
                  <p className="font-medium text-slate-300">
                    {severityStyles[severity].label} severity
                  </p>
                  <h2 className={STOP_TITLE}>{title}</h2>
                  <p className="mt-3 text-pretty text-lg text-slate-300 lg:mt-5">
                    {problem}
                  </p>
                  <code
                    data-flaw={i}
                    className="mt-4 block rounded-2xl border border-blue-100/15 bg-[#0c0e20] px-5 py-3.5 text-base leading-7 lg:mt-7"
                  >
                    <span className="block text-red-300">
                      <span className="sr-only">Before: </span>
                      {before}
                    </span>
                    <span className="block text-[#ffd057]">
                      <span className="sr-only">After: </span>
                      {after}
                    </span>
                  </code>
                </li>
              ))}
              {endings.map(({ title, body }, i) => (
                <li
                  key={title}
                  data-stop={flaws.length + i}
                  className={STOP_CLASS}
                >
                  <h2 className={STOP_TITLE}>{title}</h2>
                  <p className="mt-3 text-pretty text-lg text-slate-300 lg:mt-5">
                    {body}
                  </p>
                </li>
              ))}
            </ol>
            <div
              data-rail
              className="pointer-events-auto invisible absolute bottom-5 right-0 flex gap-1 opacity-0 still:hidden max-lg:inset-x-0 max-lg:justify-center lg:bottom-10 lg:w-[22rem]"
            >
              {flaws.map(({ title }, i) => (
                <button
                  key={title}
                  type="button"
                  data-flaw={i}
                  aria-label={`Go to flaw ${i + 1}: ${title}`}
                  onClick={() => goTo(i)}
                  className="relative size-11 rounded-full outline-none ring-yellow-300 transition-colors hover:bg-white/10 focus-visible:ring-2"
                >
                  <span className="absolute inset-0 scale-[0.7]">
                    <Pin index={i} className="inset-0" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="px-4 pb-16 story:hidden">
        <div className="sample-still mx-auto w-fit max-w-full overflow-hidden rounded-[28px] [zoom:0.3] min-[360px]:[zoom:0.325] min-[430px]:[zoom:0.4] sm:[zoom:0.61] md:[zoom:0.75] xl:[zoom:1]">
          <SamplePage />
        </div>
      </div>
    </section>
  );
}

const STOP_CLASS =
  "story:absolute story:opacity-0 max-lg:story:inset-x-0 max-lg:story:bottom-20 max-lg:story:mx-auto max-lg:story:max-w-lg lg:story:inset-y-0 lg:story:right-0 lg:story:my-auto lg:story:h-fit lg:story:w-[22rem]";
const STOP_TITLE =
  "mt-1 text-balance text-3xl font-medium leading-[1.05] tracking-[-0.02em] lg:mt-2 lg:text-5xl lg:leading-[1.02]";
