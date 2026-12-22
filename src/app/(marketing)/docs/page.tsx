import Bounded from "@/components/Bounded";
import Notice from "@/components/Notice";
import DocsHero from "@/components/docs/DocsHero";
import GuideCards from "@/components/docs/GuideCards";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: "Docs",
  description:
    "How to use Glisten AI: the critic, the generator, credits and bringing your own API key.",
  path: "/docs",
});

export default function DocsIndexPage() {
  return (
    <>
      <DocsHero />
      <Bounded className="md:pt-6 lg:pt-4">
        <GuideCards />
        <Notice />
      </Bounded>
    </>
  );
}
