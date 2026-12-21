import Bounded from "@/components/Bounded";
import Promises from "@/components/about/Promises";
import Story from "@/components/about/Story";
import { pageMetadata } from "@/lib/metadata";
import CallToAction from "@/slices/CallToAction";

export const metadata = pageMetadata({
  title: "About",
  description:
    "Why Glisten AI exists, how it helps teams ship better interfaces, and what you can count on.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <>
      <Story />

      <Bounded>
        <h2 className="text-balance text-center text-5xl font-medium md:text-7xl">
          What You Can Count On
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
