import Link from "next/link";

import StarGrid from "@/components/StarGrid";
import type { HeroContent } from "@/content/home";

import Orbit from "./Orbit";

/** The homepage's opening: what Glisten does, then its loop on an orbit. */
export default function HomeHero({ content }: { content: HeroContent }) {
  return (
    <section className="relative isolate overflow-hidden px-4 pb-14 pt-10 md:px-6 md:pb-20">
      <div className="mx-auto flex max-w-6xl flex-col items-center">
        <div className="relative w-full text-center">
          <StarGrid />
          <h1 className="mx-auto max-w-4xl text-balance text-5xl font-medium md:text-7xl">
            {content.heading}
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-balance text-lg text-slate-300 md:text-xl">
            {content.body}
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href={content.primary.href}
              className="inline-flex min-h-12 items-center rounded-full bg-[#ffd057] px-6 text-lg font-medium text-slate-950 outline-none ring-yellow-300 ring-offset-2 ring-offset-[#070815] transition-colors hover:bg-yellow-200 focus-visible:ring-2"
            >
              {content.primary.label}
            </Link>
            <Link
              href={content.secondary.href}
              className="inline-flex min-h-12 items-center rounded-full border border-blue-100/20 bg-[#0c0e20] px-6 text-lg text-blue-200 outline-none ring-yellow-300 transition-colors hover:border-yellow-200/40 hover:text-yellow-300 focus-visible:ring-2"
            >
              {content.secondary.label}
            </Link>
          </div>
        </div>
        <div className="mt-12 w-full md:mt-16">
          <Orbit steps={content.steps} />
        </div>
      </div>
    </section>
  );
}
