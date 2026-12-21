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
    // A section becomes current when its heading reaches the top third.
    const observer = new IntersectionObserver(
      (entries) => {
        const reached = entries.find((entry) => entry.isIntersecting);
        if (reached) setCurrent(reached.target.id);
      },
      { rootMargin: "0px 0px -66% 0px" },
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
