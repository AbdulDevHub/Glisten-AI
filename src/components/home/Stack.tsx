"use client";

import { useRef, type CSSProperties } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import type { IconType } from "react-icons";
import { RiOpenaiFill } from "react-icons/ri";
import {
  SiClaude,
  SiGooglegemini,
  SiNextdotjs,
  SiReact,
  SiTailwindcss,
  SiTypescript,
  SiVercel,
} from "react-icons/si";

import { stack, type StackTool } from "@/content/home";

import LogoMark from "./LogoMark";
import StackStars from "./StackStars";
import glow from "./stack-glow.jpg";

const ICONS: Record<StackTool["id"], IconType> = {
  claude: SiClaude,
  openai: RiOpenaiFill,
  gemini: SiGooglegemini,
  react: SiReact,
  typescript: SiTypescript,
  tailwind: SiTailwindcss,
  nextjs: SiNextdotjs,
  vercel: SiVercel,
};

type Place = readonly [x: number, y: number];
type Layout = {
  width: number;
  height: number;
  logo: Place;
  logoWidth: number;
  /** Across one tool's circle. */
  tool: number;
  /** In the order of `stack.tools`. */
  places: Place[];
  /** Where each tool's line starts: at the logo, or at a tool nearer to it. */
  from: ("logo" | number)[];
  /** When the light gets to each tool, counted in lines from the logo. */
  steps: number[];
};

/** One row, with the logo in the middle and 40 between everything. */
const ROW: Layout = {
  width: 1020,
  height: 140,
  logo: [510, 70],
  logoWidth: 156,
  tool: 68,
  places: [34, 142, 250, 358, 662, 770, 878, 986].map((x) => [x, 70] as const),
  from: [1, 2, 3, "logo", "logo", 4, 5, 6],
  steps: [3, 2, 1, 0, 0, 1, 2, 3],
};
/** Small screens: four above the logo and four below. */
const ROWS: Layout = {
  width: 320,
  height: 270,
  logo: [160, 135],
  logoWidth: 108,
  tool: 60,
  places: [
    [43, 31],
    [121, 31],
    [199, 31],
    [277, 31],
    [43, 239],
    [121, 239],
    [199, 239],
    [277, 239],
  ],
  from: [1, "logo", "logo", 2, 5, "logo", "logo", 6],
  steps: [1, 0, 0, 1, 1, 0, 0, 1],
};

/** The logo's height as a share of its width. */
const LOGO_RATIO = 0.89;

/** Seconds: the logo's rise, the light's trip along a line and past a tool. */
const RISE = 0.45;
const TRIP = 0.32;
const PASS = 0.14;
/** The parts of the row at rest. */
const DIM = { logo: 0.8, tool: 0.7 };

/**
 * What Glisten works with. The logo brightens, and at its brightest a light
 * leaves it along the lines, so each tool is brightest as the light passes.
 */
export default function Stack() {
  gsap.registerPlugin(useGSAP, ScrollTrigger);
  const section = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const media = gsap.matchMedia();
      const motion = "(prefers-reduced-motion: no-preference)";
      const play = (layout: Layout, name: string) => {
        const timeline = gsap.timeline({
          repeat: -1,
          scrollTrigger: {
            trigger: section.current,
            start: "top bottom",
            end: "bottom top",
            toggleActions: "play pause resume pause",
          },
        });
        timeline.to("[data-logo]", {
          keyframes: [
            {
              filter: "brightness(2)",
              opacity: 1,
              duration: RISE,
              ease: "power2.in",
            },
            {
              filter: "brightness(1)",
              opacity: DIM.logo,
              duration: 1.1,
              ease: "power2.out",
            },
          ],
        });
        layout.steps.forEach((step, i) => {
          const leaves = RISE + step * (TRIP + PASS);
          // Its front is at the end of the line halfway, its tail at the end.
          timeline.fromTo(
            `[data-signal="${name}-${i}"]`,
            { xPercent: 0 },
            { xPercent: 200, duration: TRIP * 2, ease: "none" },
            leaves,
          );
          timeline.to(
            `[data-tool="${i}"]`,
            {
              keyframes: [
                { opacity: 1, duration: 0.3, ease: "power2.in" },
                { opacity: DIM.tool, duration: 1.2, ease: "power1.inOut" },
              ],
            },
            leaves + TRIP + PASS / 2 - 0.3,
          );
        });
      };
      media.add(`${motion} and (min-width: 768px)`, () => play(ROW, "row"));
      media.add(`${motion} and (max-width: 767.98px)`, () =>
        play(ROWS, "rows"),
      );
    },
    { scope: section },
  );

  return (
    <section ref={section} className="px-3 md:px-6">
      <div className="relative isolate mx-auto max-w-[88rem] overflow-hidden rounded-[2rem] bg-[linear-gradient(#040a18,#1b2540)] px-5 py-14 ring-1 ring-inset ring-blue-100/10 md:rounded-[3rem] md:px-14 md:py-20">
        <Image
          src={glow}
          alt=""
          fill
          sizes="(min-width: 1408px) 1408px, 100vw"
          quality={90}
          className="-z-10 object-cover"
        />
        <div aria-hidden className="absolute inset-0 -z-10">
          <StackStars />
        </div>

        <h2 className="text-balance text-center text-5xl font-medium leading-[0.98] tracking-[-0.035em] md:text-7xl xl:text-[5.5rem]">
          {stack.heading}
        </h2>
        <p className="mx-auto mt-6 max-w-xl text-balance text-center text-lg text-slate-100 md:text-xl">
          {stack.body}
        </p>

        <div className="relative mx-auto mt-10 aspect-[320/270] max-w-xs md:mt-14 md:aspect-[1020/140] md:max-w-[63.75rem]">
          <Lines layout={ROWS} name="rows" className="md:hidden" />
          <Lines layout={ROW} name="row" className="max-md:hidden" />
          <div
            data-logo
            style={
              {
                "--small": `${(ROWS.logoWidth / ROWS.width) * 100}%`,
                "--wide": `${(ROW.logoWidth / ROW.width) * 100}%`,
                opacity: DIM.logo,
              } as CSSProperties
            }
            className="absolute left-1/2 top-1/2 w-[var(--small)] -translate-x-1/2 -translate-y-1/2 brightness-100 md:w-[var(--wide)]"
          >
            <LogoMark className="w-full" />
          </div>
          <ul>
            {stack.tools.map(({ id, name }, i) => {
              const Icon = ICONS[id];
              return (
                <li
                  key={id}
                  title={name}
                  style={
                    {
                      "--x": `${(ROW.places[i][0] / ROW.width) * 100}%`,
                      "--small-x": `${(ROWS.places[i][0] / ROWS.width) * 100}%`,
                      "--small-y": `${(ROWS.places[i][1] / ROWS.height) * 100}%`,
                      "--small": `${(ROWS.tool / ROWS.width) * 100}%`,
                      "--wide": `${(ROW.tool / ROW.width) * 100}%`,
                    } as CSSProperties
                  }
                  className="absolute left-[var(--small-x)] top-[var(--small-y)] aspect-square w-[var(--small)] -translate-x-1/2 -translate-y-1/2 md:left-[var(--x)] md:top-1/2 md:w-[var(--wide)]"
                >
                  <span
                    data-tool={i}
                    style={{ opacity: DIM.tool }}
                    className="grid size-full place-items-center rounded-full border border-blue-50/30 bg-blue-50/25 text-blue-50 motion-reduce:!opacity-100"
                  >
                    <Icon aria-hidden className="size-[60%]" />
                    <span className="sr-only">{name}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** A line to every tool, from edge to edge, and the light that runs along it. */
function Lines({
  layout,
  name,
  className,
}: {
  layout: Layout;
  name: string;
  className: string;
}) {
  const { width, height, logo, logoWidth, tool, places, from } = layout;
  return (
    <div aria-hidden className={`absolute inset-0 ${className}`}>
      {places.map(([x, y], i) => {
        const start = from[i];
        const [x0, y0] = start === "logo" ? logo : places[start];
        const distance = Math.hypot(x - x0, y - y0);
        const near =
          start === "logo"
            ? (logoWidth / 2) * (y === y0 ? 1 : LOGO_RATIO)
            : tool / 2;
        const length = distance - near - tool / 2;
        return (
          <span
            key={i}
            style={{
              left: `${((x0 + ((x - x0) * near) / distance) / width) * 100}%`,
              top: `${((y0 + ((y - y0) * near) / distance) / height) * 100}%`,
              width: `${(length / width) * 100}%`,
              rotate: `${Math.round((Math.atan2(y - y0, x - x0) * 180) / Math.PI)}deg`,
            }}
            className="absolute -mt-px h-0.5 origin-left overflow-hidden bg-white/10"
          >
            <span
              data-signal={`${name}-${i}`}
              className="absolute inset-y-0 -left-full w-full bg-gradient-to-r from-transparent to-blue-200"
            />
          </span>
        );
      })}
    </div>
  );
}
