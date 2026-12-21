import Link from "next/link";

import Glint from "@/components/Glint";
import { dust, starPath } from "@/components/pricing/geometry";
import { callToAction } from "@/content/home";

const STARS = dust(90, 1440, 620);

/** The closing: one bright star coming up over the hills. */
export default function LaunchNight() {
  return (
    <section className="relative isolate overflow-hidden bg-[linear-gradient(#070815,#0d1a4a_62%,#3b3a78_86%,#8a5a7c)] px-4 md:px-6">
      <svg
        aria-hidden
        viewBox="0 0 1440 620"
        preserveAspectRatio="xMidYMin slice"
        className="absolute inset-0 -z-10 size-full fill-blue-100/60"
      >
        {STARS.map(({ x, y, size }) => (
          <path
            key={`${x},${y}`}
            d={starPath(size * 1.7)}
            transform={`translate(${x} ${y})`}
          />
        ))}
      </svg>
      <div className="mx-auto grid max-w-6xl items-center gap-6 pb-44 pt-20 lg:min-h-[52rem] lg:grid-cols-[1.25fr_1fr] lg:pb-56 lg:pt-24">
        <div className="max-lg:text-center">
          <h2 className="text-balance text-5xl font-medium leading-[0.98] tracking-[-0.035em] md:text-7xl xl:text-[5.5rem]">
            {callToAction.heading}
          </h2>
          <p className="mt-6 max-w-md text-pretty text-lg text-slate-200 max-lg:mx-auto md:text-xl">
            Glisten is still being built. Send us a note and we’ll email you the
            day it opens.
          </p>
          <Link
            href={callToAction.button.href}
            className="mt-8 inline-flex min-h-12 items-center rounded-full bg-[#ffd057] px-6 text-lg font-medium text-slate-950 outline-none ring-yellow-300 ring-offset-2 ring-offset-[#0d1a4a] transition-colors hover:bg-yellow-200 focus-visible:ring-2"
          >
            {callToAction.button.label}
          </Link>
        </div>
        <Glint className="star-rise relative mx-auto w-64 md:w-80 lg:w-[27rem]" />
      </div>
      <svg
        aria-hidden
        viewBox="0 0 1440 220"
        preserveAspectRatio="none"
        className="absolute inset-x-0 -bottom-px h-32 w-full md:h-52"
      >
        <path
          d="M0 90q200-80 420-24t380-20 330 10 310-44v208H0Z"
          fill="#1d2152"
        />
        <path d="M0 150q240-70 500-18t480-22 460-10v120H0Z" fill="#070815" />
      </svg>
    </section>
  );
}
