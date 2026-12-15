import type { Metadata } from "next";

import {
  bento,
  callToAction,
  caseStudiesSection,
  hero,
  homeMeta,
  integrations,
  showcase,
} from "@/content/home";
import JsonLd from "@/components/JsonLd";
import { site } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";
import Hero from "@/slices/Hero";
import Bento from "@/slices/Bento";
import Showcase from "@/slices/Showcase";
import CaseStudies from "@/slices/CaseStudies";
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
      <Hero content={hero} />
      <Bento content={bento} />
      <Showcase content={showcase} />
      <CaseStudies content={caseStudiesSection} />
      <Integrations content={integrations} />
      <CallToAction content={callToAction} />
      {/* Last: the first section's spacing depends on being the first child. */}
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
