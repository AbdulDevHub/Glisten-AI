"use client";

import { useState, type CSSProperties } from "react";
import clsx from "clsx";
import Link from "next/link";

import ButtonLink from "@/components/ButtonLink";
import { dust, starPath } from "@/components/pricing/geometry";
import { docs, type DocEntry } from "@/content/docs";

const WIDTH = 1152;
const HEIGHT = 704;
/** None behind the title, where they would look like stray dots. */
const DUST = dust(220, 1600, HEIGHT).filter(
  ({ x, y }) => Math.hypot((x - 800) / 320, (y - 400) / 190) > 1,
);

const points = docs.map(({ map }) => ({
  x: (map.x / 100) * WIDTH,
  y: (map.y / 100) * HEIGHT,
}));
const ROUTE = `M${points.map(({ x, y }) => `${x} ${y}`).join("L")}`;

/** How far along the route each star is, from 0 to 1. */
const REACHED = points.reduce<number[]>((sums, point, i) => {
  const last = points[i - 1];
  const step = last ? Math.hypot(point.x - last.x, point.y - last.y) : 0;
  return [...sums, (sums[i - 1] ?? 0) + step];
}, []);
const LENGTH = REACHED[REACHED.length - 1];

/** Where a name goes, so the route never runs through it. */
const LABEL: Record<DocEntry["map"]["label"], string> = {
  below: "left-0 top-9 -translate-x-1/2 text-center",
  "below-right": "-left-3 top-8",
  "below-left": "-right-3 top-8 text-right",
  right: "-top-3.5 left-[3.75rem]",
  left: "-top-3.5 right-[3.75rem] text-right",
};

/**
 * The page's title in a sky, with the guides as stars on a route around it.
 * Pointing at a star lights the way there. Small screens leave the stars to the
 * cards below.
 */
export default function DocsHero() {
  const [active, setActive] = useState(0);

  return (
    <section className="relative isolate -mt-24 overflow-hidden px-4 pt-24 md:px-6">
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[radial-gradient(50%_55%_at_50%_50%,rgba(37,99,235,0.38),transparent)] [mask-image:linear-gradient(transparent,black_18%,black_75%,transparent)]"
      >
        <svg
          viewBox={`0 0 1600 ${HEIGHT}`}
          preserveAspectRatio="xMidYMid slice"
          className="size-full fill-blue-100/50"
        >
          {DUST.map(({ x, y, size }) => (
            <path
              key={`${x},${y}`}
              d={starPath(size * 1.4)}
              transform={`translate(${x} ${y})`}
            />
          ))}
        </svg>
      </div>

      <div className="relative mx-auto max-w-6xl py-24 lg:h-[44rem] lg:py-0">
        <svg
          aria-hidden
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          preserveAspectRatio="none"
          className="absolute inset-0 hidden size-full fill-none lg:block"
        >
          <path
            d={ROUTE}
            pathLength={1}
            strokeWidth="1.5"
            className="route-draw stroke-blue-200/40"
          />
          <path
            d={ROUTE}
            pathLength={1}
            strokeWidth="2.5"
            strokeDasharray="1 1"
            strokeDashoffset={1 - REACHED[active] / LENGTH}
            className="stroke-[#ffd057] transition-[stroke-dashoffset] duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
          />
        </svg>

        <div className="text-center lg:absolute lg:left-1/2 lg:top-[57%] lg:w-[34rem] lg:-translate-x-1/2 lg:-translate-y-1/2">
          <h1 className="text-balance text-5xl font-medium leading-none tracking-[-0.035em] md:text-7xl lg:text-6xl xl:text-[5.25rem]">
            Find Your Way Around
          </h1>
          <p className="mx-auto mt-6 max-w-sm text-balance text-lg text-slate-300">
            Short guides, from your first critique to running a team.
          </p>
          <ButtonLink
            href={`/docs/${docs[0].slug}`}
            className="mt-8 min-h-11 items-center"
          >
            Start with the basics
          </ButtonLink>
        </div>

        <nav aria-label="Guides" className="hidden lg:block">
          <ol onMouseLeave={() => setActive(0)} onBlur={() => setActive(0)}>
            {docs.map(({ slug, title, description, map }, i) => {
              const lit = i <= active;
              return (
                <li
                  key={slug}
                  style={
                    {
                      left: `${map.x}%`,
                      top: `${map.y}%`,
                      "--delay": `${0.15 + (REACHED[i] / LENGTH) * 1.4}s`,
                    } as CSSProperties
                  }
                  className="star-in absolute"
                >
                  <Link
                    href={`/docs/${slug}`}
                    onMouseEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    className="group outline-none"
                  >
                    <span
                      aria-hidden
                      className={clsx(
                        "absolute grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full transition-opacity duration-500 motion-reduce:transition-none",
                        "bg-[radial-gradient(closest-side,rgba(255,208,87,0.55),transparent)] ring-yellow-300 group-focus-visible:ring-2",
                        i === active ? "opacity-100" : "opacity-0",
                      )}
                    />
                    <svg
                      aria-hidden
                      viewBox="-16 -16 32 32"
                      className={clsx(
                        "absolute size-12 -translate-x-1/2 -translate-y-1/2 transition duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
                        lit ? "fill-[#ffd057]" : "fill-blue-100",
                        i === active ? "rotate-90 scale-110" : "scale-75",
                      )}
                    >
                      <path d={starPath(16)} />
                    </svg>
                    <span
                      className={clsx(
                        "absolute w-48 xl:w-[12.5rem]",
                        LABEL[map.label],
                      )}
                    >
                      <span
                        className={clsx(
                          "block whitespace-nowrap text-xl font-medium transition-colors",
                          i === active && "text-yellow-200",
                        )}
                      >
                        {title}
                      </span>
                      <span
                        className={clsx(
                          "mt-1 block text-pretty text-[0.9375rem] text-slate-300 transition-opacity duration-300 motion-reduce:transition-none",
                          i !== active && "opacity-0",
                        )}
                      >
                        {description}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </nav>
      </div>
    </section>
  );
}
