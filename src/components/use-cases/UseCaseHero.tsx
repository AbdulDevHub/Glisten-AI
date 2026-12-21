import Link from "next/link";

import SkyHeader from "@/components/SkyHeader";
import { useCases } from "@/content/use-cases";

import Constellation from "./Constellation";

/** How high each one stands on large screens. */
const PLACES = ["lg:mt-12", "lg:mt-0", "lg:mt-20"];

/** Three constellations in one sky, one per audience. Each is a link. */
export default function UseCaseHero() {
  return (
    <SkyHeader
      hour="dusk"
      sky="h-full"
      star={null}
      heading="Which One Is You?"
      intro={
        <p>
          Launching alone, juggling clients or still learning? See how a design
          critic fits into your week.
        </p>
      }
    >
      <ul className="mt-12 grid w-full gap-4 sm:gap-6 lg:mt-14 lg:grid-cols-3 lg:gap-10">
        {useCases.map(({ slug, title, hook, cover }, i) => (
          <li key={slug} className={PLACES[i]}>
            <Link
              href={`/use-cases/${slug}`}
              className="group flex items-center gap-5 rounded-3xl outline-none ring-yellow-300 focus-visible:ring-2 lg:flex-col lg:gap-6 lg:p-4 lg:text-center"
            >
              <Constellation
                cover={cover}
                plain
                className="w-32 shrink-0 bg-[radial-gradient(closest-side,rgba(147,170,255,0.28),transparent)] transition-transform duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none sm:w-40 lg:w-full lg:max-w-[21rem] [@media(hover:hover)]:group-hover:-translate-y-3 [@media(hover:hover)]:group-hover:scale-105"
              />
              <span className="block rounded-2xl bg-[#0c0a24]/80 px-5 py-4 transition-colors duration-300 group-hover:bg-[#0c0a24] max-lg:flex-1 lg:w-full">
                <span className="block text-2xl font-medium leading-tight transition-colors group-hover:text-[#ffd057] sm:text-3xl">
                  {title}
                </span>
                <span className="mt-1.5 block text-pretty text-lg text-slate-200">
                  {hook}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </SkyHeader>
  );
}
