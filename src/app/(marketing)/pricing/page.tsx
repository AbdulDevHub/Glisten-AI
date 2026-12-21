import { pageMetadata } from "@/lib/metadata";
import Link from "next/link";

import Bounded from "@/components/Bounded";
import FaqList from "@/components/FaqList";
import Highlight from "@/components/Highlight";
import Notice from "@/components/Notice";
import PageHeader from "@/components/PageHeader";
import { textLinkClass } from "@/components/textLink";
import CreditPlanner from "@/components/pricing/CreditPlanner";
import PricingCards from "@/components/pricing/PricingCards";
import { discPoints, groupStars } from "@/components/pricing/geometry";
import { creditRules, creditRuns, pricingFaqs } from "@/content/pricing";
import { PRO } from "@/lib/billing/costs";

export const metadata = pageMetadata({
  title: "Pricing",
  description:
    "Free with your own Claude or OpenAI key, or $12/month for 200 hosted credits. Team plans from $29 per seat.",
  path: "/pricing",
});

/** One star per Pro credit. Worked out here, as it's too slow for phones. */
const DISC_RADIUS = 92;
const stars = discPoints(PRO.monthlyCredits, DISC_RADIUS);
const creditLayouts = creditRuns.map(({ credits }) => ({
  size: credits,
  ...groupStars(stars, credits, DISC_RADIUS),
}));

export default function PricingPage() {
  return (
    <>
      <Bounded>
        {/* Full width, so the stars reach as far as the homepage's. */}
        <div className="w-full">
          <PageHeader
            heading={
              <>
                Simple, <Highlight>Honest</Highlight> Pricing
              </>
            }
          >
            <p>
              Free with your own API key, or a flat monthly plan with hosted
              credits. No free hosted tier and no surprise overages.
            </p>
          </PageHeader>
        </div>
        <Notice>
          Glisten AI is in development, so plans aren&rsquo;t on sale yet. These
          are the prices we will launch with.
        </Notice>

        <PricingCards creditLayouts={creditLayouts} />
      </Bounded>

      <Bounded>
        <h2 className="text-balance text-center text-5xl font-medium md:text-7xl">
          Plan Your Month
        </h2>
        <p className="mx-auto mt-6 max-w-md text-balance text-center text-lg text-slate-300">
          Every star is one of Pro&rsquo;s {PRO.monthlyCredits} monthly credits.
          Move the sliders to see how far they go.
        </p>
        <CreditPlanner />
        <dl className="mt-12 grid w-full max-w-5xl gap-8 md:grid-cols-3 md:gap-10">
          {creditRules.map(({ title, text }) => (
            <div key={title}>
              <dt className="text-lg font-medium">{title}</dt>
              <dd className="mt-2 text-pretty text-slate-300">{text}</dd>
            </div>
          ))}
        </dl>
      </Bounded>

      <Bounded>
        <div className="grid w-full max-w-5xl gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16">
          <div className="lg:sticky lg:top-16 lg:self-start">
            <h2 className="text-5xl font-medium md:text-7xl lg:text-6xl">
              Questions
            </h2>
            <p className="mt-6 max-w-xs text-pretty text-lg text-slate-300">
              Missing yours?{" "}
              <Link href="/contact" className={textLinkClass}>
                Send us a message
              </Link>
            </p>
          </div>
          <FaqList faqs={pricingFaqs} />
        </div>
      </Bounded>
    </>
  );
}
