import Link from "next/link";

import Bounded from "@/components/Bounded";
import ButtonLink from "@/components/ButtonLink";
import Notice from "@/components/Notice";
import SkyHeader from "@/components/SkyHeader";
import CheckGrid from "@/components/features/CheckGrid";
import DetailCards from "@/components/features/DetailCards";
import FixDemo from "@/components/features/FixDemo";
import GeneratorFlow from "@/components/features/GeneratorFlow";
import KeyBand from "@/components/home/KeyBand";
import { featuresMeta } from "@/content/features";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: featuresMeta.title,
  description: featuresMeta.description,
  path: "/features",
});

const headingClass =
  "text-balance text-center text-5xl font-medium leading-none tracking-[-0.03em] md:text-7xl";
const introClass =
  "mx-auto mt-6 max-w-xl text-balance text-center text-lg text-slate-300";

export default function FeaturesPage() {
  return (
    <>
      <SkyHeader
        hour="dawn"
        star="left-[7%] top-[15%]"
        heading="From Flaw to Fix"
        intro={
          <p>
            The critic marks what&rsquo;s wrong with a page. The generator
            writes the code that puts it right. Try it on this sample.
          </p>
        }
      >
        <div className="mt-12 w-full">
          <FixDemo />
        </div>
      </SkyHeader>

      {/* Daylight: the one light section, so the page doesn’t stay dark. Clipped,
          because the light that fixes each piece runs on past its edge. */}
      <section className="overflow-x-clip px-3 md:px-6">
        <div className="mx-auto max-w-[88rem] rounded-[2rem] bg-[linear-gradient(#a9d3ea,#d9eaf2_55%,#ffe2c4)] px-5 py-16 text-[#102a40] md:rounded-[3rem] md:px-14 md:py-24 xl:px-[7.2rem]">
          <h2 className="text-balance text-5xl font-medium leading-none tracking-[-0.035em] md:text-7xl">
            What the Critic Checks
          </h2>
          <p className="mt-6 max-w-xl text-pretty text-lg font-medium md:text-xl">
            Six kinds of flaw, shown on pieces of the same coffee shop. Each is
            pinned where it happens, with a fix.
          </p>
          <CheckGrid />
          <Link
            href="/docs/critic"
            className="mt-14 inline-flex min-h-12 items-center rounded-full bg-[#102a40] px-6 text-lg font-medium text-white outline-none ring-[#102a40] ring-offset-2 ring-offset-[#d9eaf2] transition-colors hover:bg-[#1f4a6e] focus-visible:ring-2"
          >
            Read the critic guide
          </Link>
        </div>
      </section>

      <Bounded>
        <h2 className={headingClass}>What the Generator Makes</h2>
        <p className={introClass}>
          One React and Tailwind file with a live preview. Ask for changes in
          chat, then take the code with you.
        </p>
        <GeneratorFlow />
        <ButtonLink
          href="/docs/generator"
          className="mt-14 min-h-11 items-center"
        >
          Read the generator guide
        </ButtonLink>
      </Bounded>

      <Bounded>
        <h2 className={headingClass}>Around Both Tools</h2>
        <DetailCards />
        <Notice />
      </Bounded>

      <KeyBand />
    </>
  );
}
