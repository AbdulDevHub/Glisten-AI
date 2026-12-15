import type { Metadata } from "next";

import { site } from "@/content/site";

type Page = {
  /** Without the site's name, which the root layout's title template adds. */
  title: string;
  description: string;
  /** Starts with "/". */
  path: string;
  /** Set for blog posts. */
  article?: { publishedTime: string; author: string };
};

/**
 * Title, description, canonical link and sharing preview for a public page.
 * Next replaces a layout's whole `openGraph` object when a page sets its own,
 * so the share image has to be repeated here.
 */
export function pageMetadata({
  title,
  description,
  path,
  article,
}: Page): Metadata {
  const { src, alt, width, height } = site.ogImage;
  const shared = {
    siteName: site.name,
    title,
    description,
    url: path,
    locale: "en_US",
    images: [{ url: src, alt, width, height }],
  };
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: article
      ? {
          ...shared,
          type: "article",
          publishedTime: article.publishedTime,
          authors: [article.author],
        }
      : { ...shared, type: "website" },
  };
}
