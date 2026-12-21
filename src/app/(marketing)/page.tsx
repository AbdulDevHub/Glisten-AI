import type { Metadata } from "next";

import { callToAction, hero, homeMeta, integrations } from "@/content/home";
import JsonLd from "@/components/JsonLd";
import { site } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";
import HomeHero from "@/components/home/HomeHero";
import UseCaseCards from "@/components/home/UseCaseCards";
import Integrations from "@/slices/Integrations";
import CallToAction from "@/slices/CallToAction";

export const metadata: Metadata = {
  ...pageMetadata({ ...homeMeta, path: "/" }),
  // The name is already in it, so the layout's template must not add it again.
  title: { absolute: homeMeta.title },
};

export default function Home() {
  return (
    <>
      <HomeHero content={hero} />
      <UseCaseCards />
      <Integrations content={integrations} />
      <CallToAction content={callToAction} />
      {/* Last: Bounded spaces the first section with `first:`. */}
      <JsonLd
        data={{
          "@type": "WebSite",
          name: site.name,
          url: site.url,
          description: site.description,
        }}
      />
    </>
  );
}
