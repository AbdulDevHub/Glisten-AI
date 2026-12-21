import type { CSSProperties } from "react";

import { changelog } from "@/content/changelog";

import Patch from "./Patch";

/**
 * Every release's patch, newest first, along an arc on large screens. Each is
 * a link down to its release, and shows its name when pointed at.
 */
export default function PatchCollection() {
  const middle = (changelog.length - 1) / 2;
  return (
    <nav aria-label="Releases" className="mt-12 w-full lg:mt-16">
      <ul className="mx-auto grid max-w-sm grid-cols-4 gap-x-3 gap-y-5 sm:max-w-xl lg:flex lg:max-w-none lg:justify-center lg:gap-3 lg:pb-16">
        {changelog.map((release, i) => {
          const place = (i - middle) / middle;
          return (
            <li
              key={release.slug}
              style={
                {
                  "--drop": `${(place * place * 3.5).toFixed(2)}rem`,
                  "--tilt": `${(place * 14).toFixed(1)}deg`,
                  "--delay": `${i * 70}ms`,
                } as CSSProperties
              }
              className="patch-in lg:w-32 lg:translate-y-[var(--drop)] lg:rotate-[var(--tilt)]"
            >
              <a
                href={`#${release.slug}`}
                className="group relative block rounded-full outline-none ring-yellow-300 ring-offset-4 ring-offset-[#070815] focus-visible:ring-2"
              >
                <Patch
                  release={release}
                  className="w-full drop-shadow-[0_10px_18px_rgba(0,0,0,0.55)] transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:-translate-y-2 group-hover:rotate-[-8deg] group-hover:scale-110 motion-reduce:transition-none"
                />
                <span className="sr-only">{release.title}</span>
                <span
                  aria-hidden
                  className="pointer-events-none absolute left-1/2 top-full z-10 mt-4 hidden w-max -translate-x-1/2 rounded-full border border-slate-100/20 bg-[#0c0e20] px-3 py-1 text-slate-100 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 lg:block"
                >
                  {release.patch.label}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
