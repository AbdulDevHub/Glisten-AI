"use client";

import { useRef, useState } from "react";
import clsx from "clsx";
import Image from "next/image";

import { screens } from "@/content/home";

/** Three real screens from the app, one at a time. */
export default function Screens() {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(event: React.KeyboardEvent) {
    const last = screens.tabs.length - 1;
    const next = {
      ArrowRight: active === last ? 0 : active + 1,
      ArrowLeft: active === 0 ? last : active - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  }

  return (
    <section className="px-4 pb-20 pt-16 md:px-6 md:pb-28 md:pt-24">
      <div className="mx-auto max-w-6xl">
        <div className="grid items-end gap-x-12 gap-y-5 lg:grid-cols-[1.2fr_1fr]">
          <h2 className="text-balance text-5xl font-medium leading-none tracking-[-0.03em] md:text-7xl">
            {screens.heading}
          </h2>
          <p className="max-w-md text-pretty text-lg text-slate-300 lg:justify-self-end">
            {screens.body}
          </p>
        </div>
        <div
          role="tablist"
          aria-label="Screens from the app"
          onKeyDown={onKeyDown}
          className="mt-10 flex w-fit gap-1 rounded-full border border-blue-100/15 bg-[#0c0e20] p-1"
        >
          {screens.tabs.map(({ label }, i) => (
            <button
              key={label}
              ref={(element) => {
                tabs.current[i] = element;
              }}
              type="button"
              role="tab"
              id={`screen-tab-${i}`}
              aria-controls={`screen-${i}`}
              aria-selected={i === active}
              tabIndex={i === active ? 0 : -1}
              onClick={() => setActive(i)}
              className={clsx(
                "min-h-11 whitespace-nowrap rounded-full px-4 font-medium outline-none ring-yellow-300 transition-colors focus-visible:ring-2 sm:px-6 sm:text-lg",
                i === active
                  ? "bg-[#ffd057] text-slate-950"
                  : "text-slate-300 hover:text-yellow-200",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="mt-5 grid">
          {screens.tabs.map(({ label, text, image, place }, i) => (
            <div
              key={label}
              role="tabpanel"
              id={`screen-${i}`}
              aria-labelledby={`screen-tab-${i}`}
              className={clsx(
                "col-start-1 row-start-1 transition-[opacity,visibility] duration-300 motion-reduce:transition-none",
                i !== active && "invisible opacity-0",
              )}
            >
              <div className="overflow-hidden rounded-3xl border border-blue-100/20 bg-[#0c0e20] p-2 shadow-[0_50px_120px_-40px_rgba(37,99,235,0.7)] sm:p-3">
                <div className="relative aspect-[1.5] overflow-hidden rounded-2xl sm:aspect-[2.62]">
                  <Image
                    src={image.src}
                    alt={image.alt}
                    width={image.width}
                    height={image.height}
                    sizes="(min-width: 1200px) 1130px, (min-width: 640px) 96vw, 165vw"
                    quality={90}
                    className={clsx("w-full object-cover sm:h-full", place)}
                  />
                </div>
              </div>
              <p className="mt-5 max-w-2xl text-pretty text-lg text-slate-300">
                {text}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
