"use client";

import { useState } from "react";
import clsx from "clsx";
import { PiCheckBold } from "react-icons/pi";

import { buttonLinkClass } from "@/components/ButtonLink";

const SIDES = [
  { side: "left", broken: 24 },
  { side: "right", broken: 16 },
] as const;
const FIXED = 24;

/** A made-up pinned issue that readers can fix. For blog posts. */
export default function PinDemo() {
  const [fixed, setFixed] = useState(false);

  return (
    <figure className="not-prose my-10 overflow-hidden rounded-2xl border border-slate-100/15 bg-[#0c0e20]">
      <div className="grid sm:grid-cols-2">
        <div className="grid place-items-center bg-[radial-gradient(70%_90%_at_50%_50%,rgba(59,130,246,0.25),transparent)] px-8 py-12">
          <div
            aria-hidden
            className="relative w-full max-w-60 rounded-xl bg-slate-100 py-6 text-slate-900"
          >
            <div
              className="transition-[padding] duration-300 motion-reduce:transition-none"
              style={{
                paddingLeft: SIDES[0].broken * 1.5,
                paddingRight: (fixed ? FIXED : SIDES[1].broken) * 1.5,
              }}
            >
              <div className="h-20 rounded-md bg-slate-300" />
              <div className="mt-3 h-3 w-3/4 rounded-full bg-slate-400" />
              <div className="mt-2 h-3 rounded-full bg-slate-300" />
            </div>
            {SIDES.map(({ side, broken }) => (
              <span
                key={side}
                className={clsx(
                  "absolute inset-y-0 grid place-items-center text-xs font-medium tabular-nums transition-[width,background-color] duration-300 motion-reduce:transition-none",
                  side === "left"
                    ? "left-0 rounded-l-xl"
                    : "right-0 rounded-r-xl",
                  fixed
                    ? "bg-emerald-400/40 text-emerald-950"
                    : "bg-rose-400/40 text-rose-950",
                )}
                style={{ width: (fixed ? FIXED : broken) * 1.5 }}
              >
                {fixed ? FIXED : broken}
              </span>
            ))}
            <span
              className={clsx(
                "absolute -right-3 -top-3 grid size-8 place-items-center rounded-full text-sm font-medium text-[#070815] transition-colors",
                fixed ? "bg-emerald-400" : "bg-rose-400",
              )}
            >
              {fixed ? <PiCheckBold /> : 1}
            </span>
          </div>
        </div>
        <div className="flex flex-col items-start border-t border-slate-100/10 p-6 sm:border-l sm:border-t-0 sm:p-8">
          <p className="text-xl font-medium">Uneven Card Padding</p>
          <p
            aria-live="polite"
            className="mb-5 mt-3 min-h-24 text-base text-slate-300"
          >
            {fixed
              ? "Both sides are 24px now, so the content sits in the middle of the card."
              : "The card padding is 24px on the left and 16px on the right. Use 24px on both sides."}
          </p>
          <button
            type="button"
            onClick={() => setFixed(!fixed)}
            className={clsx(buttonLinkClass, "mt-auto min-h-11 items-center")}
          >
            {fixed ? "Undo the fix" : "Apply the fix"}
          </button>
        </div>
      </div>
      <figcaption className="border-t border-slate-100/10 px-6 py-3 text-sm text-slate-400 sm:px-8">
        A made-up example of a pinned issue.
      </figcaption>
    </figure>
  );
}
