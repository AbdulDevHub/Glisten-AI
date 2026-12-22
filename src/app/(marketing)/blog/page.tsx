import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import clsx from "clsx";
import { PiRssSimpleBold } from "react-icons/pi";

import { buttonLinkClass } from "@/components/ButtonLink";
import SkyHeader from "@/components/SkyHeader";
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
    <SkyHeader
      hour="gold"
      sky="h-[52rem]"
      star="right-[7%] top-[13%]"
      heading="Notes From the Build"
      intro={
        <>
          <p>
            What we&rsquo;re building, why, and what we learn along the way.
          </p>
          <a
            href="/blog/rss.xml"
            className={clsx(
              buttonLinkClass,
              "mt-7 min-h-11 items-center gap-2 text-base",
            )}
          >
            <PiRssSimpleBold aria-hidden />
            RSS feed
          </a>
        </>
      }
    >
      <div className="mt-14 w-full">
        <div className="rounded-[2rem] border border-slate-100/15 bg-[#0c0e20] p-3 pb-7 shadow-[0_50px_120px_-40px_rgba(0,0,0,0.9)] md:p-5 md:pr-10">
          <PostPreview post={newest} featured />
        </div>
        <div className="mx-auto mt-16 grid max-w-5xl gap-12">
          {older.map((post) => (
            <PostPreview key={post.slug} post={post} />
          ))}
        </div>
      </div>
    </SkyHeader>
  );
}
