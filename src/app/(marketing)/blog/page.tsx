import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import clsx from "clsx";
import { PiRssSimpleBold } from "react-icons/pi";

import Bounded from "@/components/Bounded";
import { buttonLinkClass } from "@/components/ButtonLink";
import PageHeader from "@/components/PageHeader";
import PostPreview from "@/components/blog/PostPreview";
import { posts } from "@/content/blog";

const page = pageMetadata({
  title: "Blog",
  description:
    "Notes on building Glisten AI, design critique and AI UI generation.",
  path: "/blog",
});

export const metadata: Metadata = {
  ...page,
  alternates: {
    ...page.alternates,
    types: { "application/rss+xml": "/blog/rss.xml" },
  },
};

export default function BlogIndexPage() {
  const [newest, ...older] = posts;
  return (
    <Bounded>
      {/* Full width, so the stars reach as far as the homepage's. */}
      <div className="w-full">
        <PageHeader heading="Notes From the Build">
          <p>
            What we&rsquo;re building, why, and what we learn along the way.
          </p>
          <a
            href="/blog/rss.xml"
            className={clsx(
              buttonLinkClass,
              "mt-8 items-center gap-2 text-base",
            )}
          >
            <PiRssSimpleBold aria-hidden />
            RSS feed
          </a>
        </PageHeader>
      </div>

      <div className="mt-20 w-full max-w-5xl">
        <PostPreview post={newest} featured />
        <div className="mt-16 grid gap-12 border-t border-slate-100/15 pt-16">
          {older.map((post) => (
            <PostPreview key={post.slug} post={post} />
          ))}
        </div>
      </div>
    </Bounded>
  );
}
