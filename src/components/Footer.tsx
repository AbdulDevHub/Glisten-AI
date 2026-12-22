import Link from "next/link";

import FooterLink from "@/components/FooterLink";
import WordMark from "@/components/WordMark";
import { starPath } from "@/components/pricing/geometry";
import { site } from "@/content/site";

export default function Footer() {
  return (
    <footer className="relative mt-12 overflow-hidden px-4 pb-8 pt-28 md:px-6 md:pt-36">
      <Horizon />
      <div className="relative mx-auto grid max-w-6xl gap-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-24">
        <div>
          <Link
            href="/"
            className="inline-block rounded outline-none ring-yellow-300 ring-offset-8 ring-offset-[#070815] transition-opacity hover:opacity-80 focus-visible:ring-2"
          >
            <WordMark />
            <span className="sr-only">Glisten AI Home Page</span>
          </Link>
          <p className="mt-5 max-w-xs text-pretty text-slate-300">
            A design critic and a UI generator in one place.
          </p>
        </div>
        <nav
          aria-label="Footer"
          className="grid grid-cols-2 gap-x-8 gap-y-10 sm:grid-cols-3 sm:gap-x-16"
        >
          {site.footerNavigation.map(({ title, links }) => (
            <div key={title} className="min-w-32">
              <p id={`footer-${title}`} className="mb-2 font-medium text-white">
                {title}
              </p>
              <ul aria-labelledby={`footer-${title}`}>
                {links.map((link) => (
                  <li key={link.label}>
                    <FooterLink {...link} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <p className="relative mx-auto mt-14 max-w-6xl text-sm text-slate-400">
        © {new Date().getFullYear()} {site.name}
      </p>
    </footer>
  );
}

/** The edge of a planet with light behind it, and a star coming up. */
function Horizon() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_right,transparent,black_30%,black_70%,transparent)]"
    >
      <div className="absolute inset-x-0 top-0 h-32 bg-[radial-gradient(50%_100%_at_50%_100%,rgba(59,130,246,0.3),transparent)]" />
      <div className="absolute left-1/2 top-12 h-[90rem] w-[max(220vw,90rem)] -translate-x-1/2 rounded-[50%] border-t border-blue-200/70 bg-[#070815] shadow-[0_-6px_40px_rgba(96,165,250,0.35),inset_0_30px_80px_-20px_rgba(59,130,246,0.3)]" />
      <svg
        viewBox="-20 -20 40 40"
        className="absolute left-1/2 top-12 size-10 -translate-x-1/2 -translate-y-1/2 fill-[#ffd057] drop-shadow-[0_0_14px_rgba(255,208,87,0.8)]"
      >
        <path d={starPath(20)} />
      </svg>
    </div>
  );
}
