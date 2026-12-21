"use client";

import { useState } from "react";
import clsx from "clsx";
import Image from "next/image";

import { starPath } from "@/components/pricing/geometry";
import { waysIn, waysOut } from "@/content/features";
import { images } from "@/content/images";

/** The screenshots' own toolbars are cropped away, as this has its own. */
const VIEWS = [
  {
    label: "Preview",
    image: images.bentoGenerate,
    crop: "w-full -top-[13.2%]",
  },
  {
    label: "Code",
    image: images.showcase,
    crop: "w-[114%] -left-[2%] -top-[17.4%]",
  },
];

/** What goes into the generator, what it makes, and what comes out. */
export default function GeneratorFlow() {
  const [view, setView] = useState(0);

  return (
    <div className="mt-14 grid w-full gap-8 lg:grid-cols-[13rem_minmax(0,1fr)_13rem] lg:gap-0">
      <Ways items={waysIn} side="in" />
      <div className="overflow-hidden rounded-3xl border border-slate-100/20 bg-[#0c0e20] shadow-[0_40px_120px_-30px_rgba(59,130,246,0.6)]">
        <div role="group" aria-label="View" className="flex gap-1 p-2">
          {VIEWS.map(({ label }, i) => (
            <button
              key={label}
              type="button"
              aria-pressed={i === view}
              onClick={() => setView(i)}
              className={clsx(
                "min-h-11 rounded-2xl px-5 outline-none ring-yellow-300 transition-colors focus-visible:ring-2",
                i === view
                  ? "bg-blue-200/10 text-yellow-300"
                  : "text-slate-300 hover:text-yellow-200",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="relative aspect-[1632/838] overflow-hidden bg-[#050816]">
          {VIEWS.map(({ label, image, crop }, i) => (
            <Image
              key={label}
              src={image.src}
              alt={image.alt}
              width={image.width}
              height={image.height}
              sizes="(min-width: 1024px) 760px, 110vw"
              aria-hidden={i !== view}
              className={clsx(
                "absolute max-w-none transition-opacity duration-300 motion-reduce:transition-none",
                crop,
                i !== view && "opacity-0",
              )}
            />
          ))}
        </div>
      </div>
      <Ways items={waysOut} side="out" />
    </div>
  );
}

type WaysProps = {
  items: { title: string; body: string }[];
  side: "in" | "out";
};

/** A column of stars, joined to the picture by lines on large screens. */
function Ways({ items, side }: WaysProps) {
  const out = side === "out";
  return (
    <ul className="grid gap-6 sm:auto-cols-fr sm:grid-flow-col lg:grid-flow-row lg:gap-0">
      {items.map(({ title, body }) => (
        <li
          key={title}
          className={clsx(
            "relative pl-11 sm:pl-0 lg:flex lg:flex-col lg:justify-center",
            out ? "lg:pl-16" : "lg:pr-16",
          )}
        >
          <span
            aria-hidden
            className={clsx(
              "absolute top-1/2 hidden h-px w-8 bg-gradient-to-r lg:block",
              out
                ? "left-0 from-blue-200/20 to-[#ffd057]"
                : "right-0 from-[#ffd057] to-blue-200/20",
            )}
          />
          <svg
            aria-hidden
            viewBox="-16 -16 32 32"
            className={clsx(
              "absolute left-0 top-0 size-7 fill-[#ffd057] sm:static sm:mb-2 lg:absolute lg:top-1/2 lg:mb-0 lg:-translate-y-1/2",
              out ? "lg:left-6" : "lg:left-auto lg:right-6",
            )}
          >
            <path d={starPath(16)} />
          </svg>
          <h3 className="text-xl font-medium">{title}</h3>
          <p className="mt-1 text-pretty text-slate-300">{body}</p>
        </li>
      ))}
    </ul>
  );
}
