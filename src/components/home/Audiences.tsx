"use client";

import { useState } from "react";
import clsx from "clsx";
import Link from "next/link";

import Constellation from "@/components/use-cases/Constellation";
import { useCases } from "@/content/use-cases";

/** Three large links. The stars rearrange into the one you point at. */
export default function Audiences() {
  const [active, setActive] = useState(0);
  return (
    <section className="overflow-x-clip px-4 py-20 md:px-6 md:py-32">
      <div className="mx-auto grid max-w-6xl items-center gap-x-10 gap-y-8 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <h2 className="max-w-lg text-pretty text-xl text-slate-300 md:text-2xl">
            Made for People Who Ship UI
          </h2>
          <ul className="mt-6 md:mt-8">
            {useCases.map(({ slug, title, hook }, i) => (
              <li key={slug}>
                <Link
                  href={`/use-cases/${slug}`}
                  onPointerEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  className="group block rounded-2xl py-4 outline-none ring-yellow-300 focus-visible:ring-2 md:py-5"
                >
                  <span
                    className={clsx(
                      "block text-[clamp(2.4rem,5.4vw,4.75rem)] font-medium leading-none tracking-[-0.035em] transition-colors duration-300",
                      i === active ? "text-[#ffd057]" : "text-white",
                    )}
                  >
                    {title}
                  </span>
                  <span className="mt-2 block text-lg text-slate-300 md:mt-3 md:text-xl">
                    {hook}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <Constellation
          cover={useCases[active].cover}
          className="mx-auto w-full max-w-md bg-[radial-gradient(closest-side,rgba(37,99,235,0.4),transparent)] max-lg:row-start-1 lg:max-w-none lg:scale-110"
        />
      </div>
    </section>
  );
}
