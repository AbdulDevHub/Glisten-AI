import Link from "next/link";

import Bounded from "@/components/Bounded";
import Constellation from "@/components/use-cases/Constellation";
import { textLinkClass } from "@/components/textLink";
import { useCases } from "@/content/use-cases";

/** One card per audience, each with its constellation from /use-cases. */
export default function UseCaseCards() {
  return (
    <Bounded>
      <h2 className="text-balance text-center text-5xl font-medium md:text-7xl">
        Made for People Who Ship UI
      </h2>
      <p className="mx-auto mt-6 max-w-xl text-balance text-center text-lg text-slate-300">
        Examples of how Glisten fits into different kinds of work. They&rsquo;re
        illustrations, not customer stories.
      </p>
      <ul className="mt-14 grid w-full gap-5 md:grid-cols-3">
        {useCases.map(({ slug, title, hook, cover }) => (
          <li key={slug}>
            <Link
              href={`/use-cases/${slug}`}
              className="group flex h-full flex-col overflow-hidden rounded-3xl border border-slate-100/15 bg-[#0c0e20] outline-none ring-yellow-300 transition-[border-color,box-shadow] duration-300 hover:border-yellow-200/60 hover:shadow-[0_24px_70px_-24px_rgba(255,208,87,0.5)] focus-visible:ring-2"
            >
              <span className="block bg-[radial-gradient(80%_100%_at_50%_30%,rgba(59,130,246,0.3),transparent)] p-6">
                <Constellation
                  cover={cover}
                  plain
                  className="mx-auto h-44 w-full"
                />
              </span>
              <span className="block border-t border-slate-100/10 p-6 md:p-7">
                <span className="block text-2xl font-medium transition-colors group-hover:text-yellow-200">
                  {title}
                </span>
                <span className="mt-2 block text-pretty text-slate-300">
                  {hook}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/use-cases" className={`mt-10 text-lg ${textLinkClass}`}>
        Compare all three side by side
      </Link>
    </Bounded>
  );
}
