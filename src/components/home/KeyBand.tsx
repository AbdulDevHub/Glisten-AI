import Link from "next/link";
import { RiOpenaiFill } from "react-icons/ri";
import { SiClaude, SiGooglegemini } from "react-icons/si";

import { PRO, priceLabel, TEAM } from "@/lib/billing/costs";

/** What it costs, starting with the free way in: a key of your own. */
export default function KeyBand() {
  return (
    <section className="px-3 md:px-6">
      <div className="group relative isolate mx-auto grid max-w-[88rem] items-center gap-10 overflow-hidden rounded-[2rem] bg-[#ffd057] px-6 py-14 text-[#070815] md:rounded-[3rem] md:px-14 md:py-20 lg:grid-cols-[1.15fr_1fr] xl:px-[7.2rem]">
        <div>
          <h2 className="text-balance text-5xl font-medium leading-[0.98] tracking-[-0.035em] md:text-7xl xl:text-[5.5rem]">
            Free With Your Own Key
          </h2>
          <p className="mt-6 max-w-lg text-pretty text-lg font-medium md:text-xl">
            Add a Claude, OpenAI or Gemini API key and the critic and the
            generator are both free. You only pay your AI provider for what you
            use.
          </p>
          <p className="mt-4 max-w-lg text-pretty text-lg">
            No key? Pro is {priceLabel(PRO)} a month with {PRO.monthlyCredits}{" "}
            credits. Team is {priceLabel(TEAM)} a seat, with credits everyone
            shares.
          </p>
          <Link
            href="/pricing"
            className="mt-8 inline-flex min-h-12 items-center rounded-full bg-[#070815] px-6 text-lg font-medium text-white outline-none ring-[#070815] ring-offset-2 ring-offset-[#ffd057] transition-colors hover:bg-[#1c2350] focus-visible:ring-2"
          >
            Compare plans
          </Link>
        </div>
        <div aria-hidden className="relative [perspective:900px]">
          <Key />
        </div>
      </div>
    </section>
  );
}

/** The logo as the key's handle. It turns in the lock when you point at it. */
function Key() {
  return (
    <div className="mx-auto w-full max-w-md -rotate-[24deg] lg:max-w-none lg:scale-110">
      <svg
        viewBox="0 0 520 220"
        className="w-full overflow-visible transition-transform duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none [@media(hover:hover)]:group-hover:[transform:rotateX(180deg)]"
      >
        <g fill="#070815">
          <rect x="186" y="92" width="320" height="36" rx="18" />
          <path d="M400 120h34v44q0 10-10 10h-14q-10 0-10-10ZM452 120h34v62q0 10-10 10h-14q-10 0-10-10Z" />
          <path
            fillRule="evenodd"
            transform="translate(0 6) scale(5.9)"
            d="M36.35 20.05c.86-1.48.86-3.3 0-4.78L29.5 3.39A4.79 4.79 0 0025.35 1h-13.7c-1.72 0-3.3.91-4.15 2.4L.64 15.26a4.79 4.79 0 000 4.78L7.5 31.93a4.79 4.79 0 004.14 2.39h13.71c1.71 0 3.3-.91 4.15-2.4l6.85-11.87zM18.12 6.48a.81.81 0 00-.3.39l-.77 2.11a12.14 12.14 0 01-7.23 7.23L7.7 17a.81.81 0 000 1.52l2.12.78a12.14 12.14 0 017.23 7.23l.77 2.11a.81.81 0 001.53 0l.77-2.11a12.14 12.14 0 017.23-7.23l2.12-.78a.8.8 0 000-1.52l-2.12-.78a12.14 12.14 0 01-7.23-7.23l-.77-2.11a.81.81 0 00-1.23-.39z"
          />
        </g>
      </svg>
      <div className="absolute left-[44%] top-[84%] flex rotate-[24deg] gap-3 text-4xl md:text-5xl">
        <span className="grid size-16 place-items-center rounded-2xl bg-[#070815] text-[#ffd057] md:size-20">
          <SiClaude />
        </span>
        <span className="grid size-16 place-items-center rounded-2xl bg-[#070815] text-[#ffd057] md:size-20">
          <RiOpenaiFill />
        </span>
        <span className="grid size-16 place-items-center rounded-2xl bg-[#070815] text-[#ffd057] md:size-20">
          <SiGooglegemini />
        </span>
      </div>
    </div>
  );
}
