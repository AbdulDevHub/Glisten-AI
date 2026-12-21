import clsx from "clsx";
import Link from "next/link";
import { PiArrowLeftBold } from "react-icons/pi";

import { starPath } from "@/components/pricing/geometry";
import { docs } from "@/content/docs";

/** The guides as a trail of stars. Small screens only get the way back. */
export default function DocsNav({ current }: { current: string }) {
  return (
    <nav aria-label="Docs" className="lg:sticky lg:top-28 lg:self-start">
      <Link
        href="/docs"
        className="-ml-1 inline-flex min-h-11 items-center gap-2 rounded px-1 text-slate-300 outline-none ring-yellow-300 transition-colors hover:text-yellow-200 focus-visible:ring-2"
      >
        <PiArrowLeftBold aria-hidden />
        All Guides
      </Link>
      <ol className="mt-4 hidden lg:block">
        {docs.map(({ slug, title }) => {
          const active = slug === current;
          return (
            <li
              key={slug}
              className="relative before:absolute before:left-2 before:top-0 before:h-full before:w-px before:-translate-x-1/2 before:bg-blue-200/20 first:before:top-1/2 first:before:h-1/2 last:before:h-1/2"
            >
              <Link
                href={`/docs/${slug}`}
                aria-current={active ? "page" : undefined}
                className={clsx(
                  "group relative flex min-h-11 items-center gap-3 rounded outline-none ring-yellow-300 transition-colors focus-visible:ring-2",
                  active
                    ? "font-medium text-yellow-200"
                    : "text-slate-300 hover:text-yellow-200",
                )}
              >
                <svg
                  aria-hidden
                  viewBox="-8 -8 16 16"
                  className={clsx(
                    "size-4 shrink-0 transition duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
                    active
                      ? "scale-150 fill-[#ffd057]"
                      : "fill-blue-200 group-hover:rotate-90 group-hover:scale-125 group-hover:fill-[#ffd057]",
                  )}
                >
                  <path d={starPath(8)} />
                </svg>
                {title}
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
