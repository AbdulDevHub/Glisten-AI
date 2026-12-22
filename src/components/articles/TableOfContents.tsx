"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";

import { starPath } from "@/components/pricing/geometry";

type Heading = { id: string; text: string };

/** An article's sections, with the one being read marked by a star. */
export default function TableOfContents({
  title,
  headings,
}: {
  title: string;
  headings: Heading[];
}) {
  const [current, setCurrent] = useState(headings[0]?.id);

  useEffect(() => {
    // The current section is the last one whose heading has reached the top
    // third. Everything above the screen counts, so long jumps work too.
    const reached = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (isIntersecting) reached.add(target.id);
          else reached.delete(target.id);
        }
        const last = headings.findLast(({ id }) => reached.has(id));
        setCurrent((last ?? headings[0])?.id);
      },
      { rootMargin: "100000px 0px -66% 0px" },
    );
    for (const { id } of headings) {
      const heading = document.getElementById(id);
      if (heading) observer.observe(heading);
    }
    return () => observer.disconnect();
  }, [headings]);

  return (
    <nav aria-labelledby="contents">
      <h2 id="contents" className="font-medium">
        {title}
      </h2>
      <ul className="mt-3">
        {headings.map(({ id, text }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={id === current ? "location" : undefined}
              className={clsx(
                "flex min-h-11 items-center gap-3 text-pretty rounded py-2 text-[0.9375rem] outline-none ring-yellow-300 transition-colors focus-visible:ring-2",
                id === current
                  ? "text-yellow-200"
                  : "text-slate-300 hover:text-white",
              )}
            >
              <svg
                aria-hidden
                viewBox="-8 -8 16 16"
                className={clsx(
                  "size-3.5 shrink-0 transition-colors",
                  id === current ? "fill-[#ffd057]" : "fill-slate-100/25",
                )}
              >
                <path d={starPath(8)} />
              </svg>
              {text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
