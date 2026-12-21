import Bounded from "@/components/Bounded";
import ButtonLink from "@/components/ButtonLink";
import Monogram from "@/components/about/Monogram";
import Promises from "@/components/about/Promises";
import Story from "@/components/about/Story";
import { MAKER_URL } from "@/content/about";
import { pageMetadata } from "@/lib/metadata";
import CallToAction from "@/slices/CallToAction";

export const metadata = pageMetadata({
  title: "About",
  description:
    "How a landing page for a made-up product became a real one, who builds it, and how.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <>
      <Story />

      <Bounded>
        <div className="group grid w-full items-center gap-8 rounded-3xl border border-slate-100/15 bg-[#0c0e20] p-6 md:p-10 lg:grid-cols-[22rem_minmax(0,1fr)] lg:gap-14">
          <Monogram className="mx-auto w-full max-w-sm rounded-2xl bg-[radial-gradient(80%_100%_at_50%_30%,rgba(59,130,246,0.35),transparent)]" />
          <div>
            <h2 className="text-balance text-4xl font-medium md:text-5xl">
              Built by One Person
            </h2>
            <p className="mt-5 text-pretty text-xl text-slate-300 md:text-2xl md:leading-relaxed">
              Abdul Khan, an independent developer, makes all of Glisten. Write
              to us and your message goes straight to the person building it.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/contact" className="min-h-11 items-center">
                Send a message
              </ButtonLink>
              <ButtonLink href={MAKER_URL} className="min-h-11 items-center">
                Abdul on GitHub
              </ButtonLink>
            </div>
          </div>
        </div>
      </Bounded>

      <Bounded>
        <h2 className="text-balance text-center text-5xl font-medium md:text-7xl">
          How We Run It
        </h2>
        <Promises />
      </Bounded>

      <CallToAction
        content={{
          heading: "Be There When It Opens",
          button: {
            label: "Tell me when it launches",
            href: "/contact?topic=early-access",
          },
        }}
      />
    </>
  );
}
