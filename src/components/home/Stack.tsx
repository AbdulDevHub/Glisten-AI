"use client";

import { useRef, type CSSProperties } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import type { IconType } from "react-icons";
import { RiOpenaiFill } from "react-icons/ri";
import {
  SiClaude,
  SiNextdotjs,
  SiReact,
  SiTailwindcss,
  SiVercel,
} from "react-icons/si";

import { stack, type StackTool } from "@/content/home";

import LogoMark from "./LogoMark";

const ICONS: Record<StackTool["id"], IconType> = {
  claude: SiClaude,
  openai: RiOpenaiFill,
  react: SiReact,
  tailwind: SiTailwindcss,
  nextjs: SiNextdotjs,
  vercel: SiVercel,
};

type Place = readonly [x: number, y: number];
type Layout = {
  width: number;
  height: number;
  logo: Place;
  /** In the order of `stack.tools`. */
  places: Place[];
  /** The two places each tool's line joins, starting nearest the logo. */
  from: ("logo" | number)[];
};

/** One row, with the logo in the middle. */
const ROW: Layout = {
  width: 1200,
  height: 150,
  logo: [600, 75],
  places: [
    [125, 75],
    [275, 75],
    [425, 75],
    [775, 75],
    [925, 75],
    [1075, 75],
  ],
  from: [1, 2, "logo", "logo", 3, 4],
};
/** Small screens: three above the logo and three below. */
const ROWS: Layout = {
  width: 320,
  height: 290,
  logo: [160, 145],
  places: [
    [270, 32],
    [50, 32],
    [160, 32],
    [160, 258],
    [50, 258],
    [270, 258],
  ],
  from: [2, 2, "logo", "logo", 3, 3],
};

/** How far a tool is from the logo, counted in tools. */
const step = (index: number) => (index < 3 ? 2 - index : index - 3);

/** The star in the logo, for the large shapes in the background. */
const LOGO_STAR =
  "M18.12 6.48a.81.81 0 00-.3.39l-.77 2.11a12.14 12.14 0 01-7.23 7.23L7.7 17a.81.81 0 000 1.52l2.12.78a12.14 12.14 0 017.23 7.23l.77 2.11a.81.81 0 001.53 0l.77-2.11a12.14 12.14 0 017.23-7.23l2.12-.78a.8.8 0 000-1.52l-2.12-.78a12.14 12.14 0 01-7.23-7.23l-.77-2.11a.81.81 0 00-1.23-.39z";

/**
 * What Glisten works with. The logo brightens, and its light travels outwards
 * along the lines, through one tool after another.
 */
export default function Stack() {
  gsap.registerPlugin(useGSAP, ScrollTrigger);
  const section = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        const each = (index: number) => step(index) * 0.3;
        const signals = gsap.utils.toArray<HTMLElement>("[data-signal]");
        const timeline = gsap.timeline({
          repeat: -1,
          defaults: { ease: "power2.inOut" },
          scrollTrigger: {
            trigger: section.current,
            start: "top bottom",
            end: "bottom top",
            toggleActions: "play pause resume pause",
          },
        });
        timeline
          .to("[data-logo]", {
            keyframes: [
              {
                filter: "brightness(2.2)",
                opacity: 1,
                duration: 0.4,
                ease: "power2.in",
              },
              { filter: "brightness(1.3)", opacity: 1, duration: 0.9 },
            ],
          })
          .fromTo(
            signals,
            { xPercent: 0 },
            {
              xPercent: 200,
              duration: 1,
              stagger: (i) => each(Number(signals[i].dataset.signal)),
            },
            0.1,
          );
        stack.tools.forEach((_, i) => {
          timeline.to(
            `[data-tool="${i}"]`,
            {
              keyframes: [
                {
                  opacity: 1,
                  boxShadow: "0 0 32px 4px rgba(191,219,254,0.75)",
                  duration: 1,
                },
                {
                  opacity: 0.75,
                  boxShadow: "0 0 32px 4px rgba(191,219,254,0)",
                  duration: 1,
                },
              ],
            },
            0.2 + each(i),
          );
        });
      });
    },
    { scope: section },
  );

  return (
    <section ref={section} className="px-3 md:px-6">
      <div className="relative isolate mx-auto max-w-[88rem] overflow-hidden rounded-[2rem] bg-[linear-gradient(160deg,#2a3bc0,#3a37b8_55%,#5a3bb0)] px-5 py-14 md:rounded-[3rem] md:px-14 md:py-20">
        <svg
          aria-hidden
          viewBox="0 0 1200 700"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 -z-10 size-full"
        >
          <defs>
            <linearGradient id="stack-star" x1="0" x2="1">
              <stop stopColor="#fff" stopOpacity="0" />
              <stop offset="1" stopColor="#fff" stopOpacity="0.07" />
            </linearGradient>
          </defs>
          {[-250, 130, 510].map((x) => (
            <path
              key={x}
              d={LOGO_STAR}
              transform={`translate(${x} -190) rotate(-8 400 540) scale(38)`}
              fill="url(#stack-star)"
              stroke="#fff"
              strokeOpacity="0.1"
              strokeWidth="1.5"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>

        <h2 className="text-balance text-center text-5xl font-medium leading-[0.98] tracking-[-0.035em] md:text-7xl xl:text-[5.5rem]">
          {stack.heading}
        </h2>
        <p className="mx-auto mt-6 max-w-xl text-balance text-center text-lg text-slate-100 md:text-xl">
          {stack.body}
        </p>

        <div className="relative mx-auto mt-10 aspect-[320/290] max-w-xs md:mt-14 md:aspect-[1200/150] md:max-w-none">
          <Lines layout={ROWS} className="md:hidden" />
          <Lines layout={ROW} className="max-md:hidden" />
          <div
            data-logo
            className="absolute left-1/2 top-1/2 w-[32%] -translate-x-1/2 -translate-y-1/2 brightness-[1.3] md:w-[13%]"
          >
            {/* Dark glass, so the blue logo stands out from the blue panel. */}
            <div className="absolute inset-[3%] bg-[#080b2e] [clip-path:polygon(25%_0,75%_0,100%_50%,75%_100%,25%_100%,0_50%)]" />
            <LogoMark className="relative w-full" />
          </div>
          <ul>
            {stack.tools.map(({ id, name }, i) => {
              const Icon = ICONS[id];
              return (
                <li
                  key={id}
                  data-tool={i}
                  title={name}
                  style={
                    {
                      "--x": `${(ROW.places[i][0] / ROW.width) * 100}%`,
                      "--small-x": `${(ROWS.places[i][0] / ROWS.width) * 100}%`,
                      "--small-y": `${(ROWS.places[i][1] / ROWS.height) * 100}%`,
                    } as CSSProperties
                  }
                  className="absolute left-[var(--small-x)] top-[var(--small-y)] grid aspect-square w-[19%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-blue-100/60 bg-[#080b2e] text-white opacity-75 shadow-[0_0_32px_4px_rgba(191,219,254,0)] md:left-[var(--x)] md:top-1/2 md:w-[7%]"
                >
                  <Icon aria-hidden className="size-[55%]" />
                  <span className="sr-only">{name}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** How much of a line is hidden behind the logo or a tool, at each end. */
const HIDDEN = { logo: 0.45, tool: 0.28 };

/** A line to every tool, and the light that runs along it with a fading tail. */
function Lines({ layout, className }: { layout: Layout; className: string }) {
  const { width, height, logo, places, from } = layout;
  return (
    <div aria-hidden className={`absolute inset-0 ${className}`}>
      {places.map(([x, y], i) => {
        const start = from[i];
        const [x0, y0] = start === "logo" ? logo : places[start];
        const near = start === "logo" ? HIDDEN.logo : HIDDEN.tool;
        const length = Math.hypot(x - x0, y - y0) * (1 - near - HIDDEN.tool);
        return (
          <span
            key={i}
            style={{
              left: `${((x0 + (x - x0) * near) / width) * 100}%`,
              top: `${((y0 + (y - y0) * near) / height) * 100}%`,
              width: `${(length / width) * 100}%`,
              rotate: `${Math.round((Math.atan2(y - y0, x - x0) * 180) / Math.PI)}deg`,
            }}
            className="absolute h-[1.5px] origin-left overflow-hidden bg-white/35"
          >
            <span
              data-signal={i}
              className="absolute inset-y-0 -left-full w-full bg-gradient-to-r from-transparent from-30% to-white"
            />
          </span>
        );
      })}
    </div>
  );
}
