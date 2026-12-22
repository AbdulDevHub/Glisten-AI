"use client";

import { useRef, useState } from "react";
import clsx from "clsx";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { chapters } from "@/content/about";

import Galaxy from "./Galaxy";

/**
 * The page's title, then the story, beside a galaxy that stays in view and
 * grows chapter by chapter. On phones the galaxy stays at the top.
 */
export default function Story() {
  gsap.registerPlugin(useGSAP, ScrollTrigger);
  const story = useRef<HTMLElement>(null);
  const [chapter, setChapter] = useState<number | null>(null);

  useGSAP(
    () => {
      gsap.utils
        .toArray<HTMLElement>("[data-chapter]", story.current)
        .forEach((item, i) => {
          ScrollTrigger.create({
            trigger: item,
            start: "top 70%",
            onEnter: () => setChapter(i),
            onLeaveBack: () => setChapter(i === 0 ? null : i - 1),
          });
        });
    },
    { scope: story },
  );

  return (
    <section ref={story} className="relative px-4 md:px-6">
      <div className="mx-auto max-w-6xl lg:grid lg:grid-cols-2 lg:gap-x-16">
        <div className="pb-6 pt-10 text-center lg:flex lg:min-h-[calc(100svh-6rem)] lg:flex-col lg:justify-center lg:pb-24 lg:pt-0 lg:text-left">
          <h1 className="text-balance text-[2.7rem] font-medium leading-none tracking-[-0.035em] sm:text-5xl md:text-7xl">
            Catch Design Problems Before Your Users Do
          </h1>
          <p className="mx-auto mt-6 max-w-md text-pretty text-lg text-slate-300 lg:mx-0">
            Glisten shows you what to fix in an interface, and writes the code
            to fix it.
          </p>
        </div>

        <div className="sticky top-0 z-10 bg-[#070815] pb-10 pt-4 [mask-image:linear-gradient(black_calc(100%-2.5rem),transparent)] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:flex lg:h-svh lg:flex-col lg:items-center lg:justify-center lg:self-start lg:bg-transparent lg:py-0 lg:[mask-image:none]">
          <Galaxy
            chapter={chapter}
            className="mx-auto aspect-square w-[min(100%,38svh)] lg:w-[min(100%,72svh)]"
          />
        </div>

        <ol className="pb-10 lg:col-start-1 lg:pb-[20svh]">
          {chapters.map(({ title, body }, i) => (
            <li
              key={title}
              data-chapter
              className="flex min-h-[46svh] flex-col justify-center py-8 text-center lg:min-h-[70svh] lg:text-left"
            >
              <h2
                className={clsx(
                  "text-balance text-4xl font-medium transition-colors duration-500 md:text-5xl",
                  i === chapter && "text-[#ffd057]",
                )}
              >
                {title}
              </h2>
              <p className="mx-auto mt-4 max-w-md text-pretty text-lg text-slate-300 lg:mx-0">
                {body}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
