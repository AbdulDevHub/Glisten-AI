import type { Metadata } from "next";

import { homeMeta } from "@/content/home";
import JsonLd from "@/components/JsonLd";
import { site } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";
import Audiences from "@/components/home/Audiences";
import KeyBand from "@/components/home/KeyBand";
import LaunchNight from "@/components/home/LaunchNight";
import Screens from "@/components/home/Screens";
import Stack from "@/components/home/Stack";
import Teardown from "@/components/home/Teardown";

export const metadata: Metadata = {
  ...pageMetadata({ ...homeMeta, path: "/" }),
  // The name is already in it, so the layout's template must not add it again.
  title: { absolute: homeMeta.title },
};

export default function Home() {
  return (
    <>
      <Teardown />
      <Screens />
      <Stack />
      <Audiences />
      <KeyBand />
      <LaunchNight />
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
