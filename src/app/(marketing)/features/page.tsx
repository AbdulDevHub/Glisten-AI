import Bounded from "@/components/Bounded";
import ButtonLink from "@/components/ButtonLink";
import Notice from "@/components/Notice";
import StarGrid from "@/components/StarGrid";
import CheckGrid from "@/components/features/CheckGrid";
import DetailCards from "@/components/features/DetailCards";
import FixDemo from "@/components/features/FixDemo";
import GeneratorFlow from "@/components/features/GeneratorFlow";
import { featuresMeta } from "@/content/features";
import { pageMetadata } from "@/lib/metadata";
import CallToAction from "@/slices/CallToAction";

export const metadata = pageMetadata({
  title: featuresMeta.title,
  description: featuresMeta.description,
  path: "/features",
});

const headingClass =
  "text-balance text-center text-5xl font-medium md:text-7xl";
const introClass =
  "mx-auto mt-6 max-w-xl text-balance text-center text-lg text-slate-300";

export default function FeaturesPage() {
  return (
    <>
      <Bounded>
        <div className="relative w-full">
          <StarGrid />
          <h1 className={headingClass}>From Flaw to Fix</h1>
          <p className={introClass}>
            The critic marks what&rsquo;s wrong with a page. The generator
            writes the code that puts it right. Try it on this sample.
          </p>
          <div className="mt-10">
            <FixDemo />
          </div>
        </div>
      </Bounded>

      <Bounded>
        <h2 className={headingClass}>What the Critic Checks</h2>
        <p className={introClass}>
          Upload a screenshot or give it a URL. Every issue is pinned where it
          happens, with a severity and a suggested fix.
        </p>
        <CheckGrid />
        <ButtonLink href="/docs/critic" className="mt-14 min-h-11 items-center">
          Read the critic guide
        </ButtonLink>
      </Bounded>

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

      <CallToAction
        content={{
          heading: "Start Free With Your Own Key",
          button: { label: "View pricing", href: "/pricing" },
        }}
      />
    </>
  );
}
