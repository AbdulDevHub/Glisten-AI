"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import Link from "next/link";
import { PiArrowRightBold } from "react-icons/pi";

import { useCases } from "@/content/use-cases";
import usePrefersReducedMotion from "@/hooks/usePrefersReducedMotion";

import Constellation from "./Constellation";

/** Milliseconds each constellation stays while the page plays by itself. */
const STAY = 3500;

/**
 * Three doors, one per audience. Pointing at one rearranges the stars to
 * match. Until then they go round once by themselves.
 */
export default function UseCaseHero() {
  const [active, setActive] = useState(0);
  const [turns, setTurns] = useState(0);
  const prefersReducedMotion = usePrefersReducedMotion();
  const playing = !prefersReducedMotion && turns < useCases.length;

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      setActive((turns + 1) % useCases.length);
      setTurns(turns + 1);
    }, STAY);
    return () => clearTimeout(timer);
  }, [playing, turns]);

  function choose(index: number) {
    setActive(index);
    setTurns(useCases.length);
  }

  return (
    <section className="relative isolate overflow-hidden px-4 pb-14 pt-10 md:px-6 md:pb-20">
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[radial-gradient(45%_60%_at_70%_50%,rgba(37,99,235,0.4),transparent)] [mask-image:linear-gradient(transparent,black_18%,black_75%,transparent)]"
      />
      <div className="mx-auto grid max-w-6xl items-center gap-x-12 gap-y-8 lg:grid-cols-2">
        <div className="text-center lg:text-left">
          <h1 className="text-balance text-5xl font-medium md:text-6xl xl:text-[3.9rem] xl:leading-[1.05]">
            Find the Workflow That Fits You
          </h1>
          <p className="mx-auto mt-5 max-w-lg text-pretty text-lg text-slate-300 lg:mx-0">
            Launching alone, juggling clients or still learning? See how a
            design critic fits into your week.
          </p>
        </div>
        <Constellation
          cover={useCases[active].cover}
          className="mx-auto w-full max-w-xl lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:max-w-none"
        />
        <ul className="grid gap-3">
          {useCases.map(({ slug, title, hook, cover }, i) => (
            <li key={slug}>
              <Link
                href={`/use-cases/${slug}`}
                onPointerEnter={() => choose(i)}
                onFocus={() => choose(i)}
                className={clsx(
                  "flex items-center gap-4 rounded-2xl border p-3 pr-5 outline-none ring-yellow-300 transition-[border-color,background-color,box-shadow] duration-300 focus-visible:ring-2 motion-reduce:transition-none",
                  i === active
                    ? "border-yellow-200/60 bg-[#12142e] shadow-[0_18px_50px_-20px_rgba(255,208,87,0.55)]"
                    : "border-slate-100/15 bg-[#0c0e20]/70",
                )}
              >
                <span className="w-20 shrink-0 bg-[radial-gradient(closest-side,rgba(59,130,246,0.4),transparent)] sm:w-24">
                  <Constellation cover={cover} plain className="w-full" />
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className={clsx(
                      "block text-xl font-medium transition-colors sm:text-2xl",
                      i === active && "text-[#ffd057]",
                    )}
                  >
                    {title}
                  </span>
                  <span className="mt-0.5 block text-pretty text-slate-300">
                    {hook}
                  </span>
                </span>
                <PiArrowRightBold
                  aria-hidden
                  className={clsx(
                    "shrink-0 text-xl transition duration-300 motion-reduce:transition-none",
                    i === active
                      ? "translate-x-1 text-[#ffd057]"
                      : "text-slate-500",
                  )}
                />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
