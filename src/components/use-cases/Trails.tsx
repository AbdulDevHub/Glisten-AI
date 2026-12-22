import clsx from "clsx";
import Link from "next/link";

import { starPath } from "@/components/pricing/geometry";
import { plans } from "@/content/pricing";
import { useCases } from "@/content/use-cases";

import RoundCost from "./RoundCost";

/** Every workflow as a trail of stars, side by side. */
export default function Trails() {
  return (
    <div className="mt-14 grid w-full gap-5 lg:grid-cols-3">
      {useCases.map(({ slug, title, steps, runs, plan }) => (
        <article
          key={slug}
          className="group relative flex flex-col rounded-3xl border border-slate-100/15 bg-[#0c0e20] ring-yellow-300 transition-[border-color,box-shadow] duration-300 hover:border-yellow-200/60 hover:shadow-[0_24px_70px_-24px_rgba(255,208,87,0.5)] has-[a:focus-visible]:ring-2"
        >
          <div className="flex-1 rounded-t-3xl bg-[radial-gradient(90%_80%_at_50%_30%,rgba(59,130,246,0.28),transparent)] p-6 md:p-7">
            <h3 className="text-2xl font-medium">
              <Link
                href={`/use-cases/${slug}`}
                className="outline-none transition-colors after:absolute after:inset-0 group-hover:text-yellow-200"
              >
                {title}
              </Link>
            </h3>
            <ol className="mt-5">
              {steps.map(({ title }, i) => (
                <li
                  key={title}
                  className="relative flex min-h-14 items-center gap-4 text-lg before:absolute before:left-3 before:top-0 before:h-full before:w-px before:-translate-x-1/2 before:bg-blue-200/30 first:before:top-1/2 first:before:h-1/2 last:before:h-1/2"
                >
                  <svg
                    aria-hidden
                    viewBox="-16 -16 32 32"
                    style={{ transitionDelay: `${i * 70}ms` }}
                    className={clsx(
                      "relative size-6 shrink-0 transition duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:rotate-90 group-hover:scale-125 group-hover:fill-[#ffd057] motion-reduce:transition-none",
                      i === 0 ? "fill-[#ffd057]" : "fill-blue-100",
                    )}
                  >
                    <path d={starPath(16)} />
                  </svg>
                  {title}
                </li>
              ))}
            </ol>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100/10 px-6 py-5 text-slate-300 md:px-7">
            <RoundCost runs={runs} />
            <p>{plans.find(({ id }) => id === plan.id)?.name} plan</p>
          </div>
        </article>
      ))}
    </div>
  );
}
