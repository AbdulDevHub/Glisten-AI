import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PiArrowLeftBold } from "react-icons/pi";

import Bounded from "@/components/Bounded";
import StarGrid from "@/components/StarGrid";
import JsonLd from "@/components/JsonLd";
import PostCover from "@/components/blog/PostCover";
import PostPreview, { PostMeta } from "@/components/blog/PostPreview";
import TableOfContents from "@/components/blog/TableOfContents";
import { proseLinkClass } from "@/components/textLink";
import { readPost } from "@/lib/blog";
import { site } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";
import { getPost, posts } from "@/content/blog";

type Props = { params: Promise<{ slug: string }> };

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();
  const others = posts.filter((other) => other !== post).slice(0, 2);
  const { default: Content } = await import(`@/content/blog/${slug}.mdx`);

  return (
    <Bounded as="article">
      <JsonLd
        data={{
          "@type": "BlogPosting",
          headline: post.title,
          description: post.description,
          datePublished: post.date,
          author: { "@type": "Person", name: post.author },
          url: `${site.url}/blog/${post.slug}`,
          image: `${site.url}${site.ogImage.src}`,
        }}
      />
      <div className="w-full max-w-5xl">
        <header className="relative grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_27rem]">
          <StarGrid />
          <div>
            <Link
              href="/blog"
              className="-ml-1 inline-flex min-h-11 items-center gap-2 rounded px-1 text-slate-300 outline-none ring-yellow-300 transition-colors hover:text-yellow-200 focus-visible:ring-2"
            >
              <PiArrowLeftBold aria-hidden />
              All Posts
            </Link>
            <h1 className="mt-4 text-balance text-5xl font-medium md:text-6xl">
              {post.title}
            </h1>
            <p className="mt-6 max-w-2xl text-pretty text-xl text-slate-300">
              {post.description}
            </p>
            <div className="mt-6 flex flex-wrap gap-x-5 text-sm">
              <p className="text-white">{post.author}</p>
              <PostMeta post={post} />
            </div>
          </div>
          <PostCover
            cover={post.cover}
            className="relative aspect-[3/2] rounded-3xl border border-slate-100/15 sm:aspect-[21/9] lg:aspect-[5/4]"
          />
        </header>

        <div className="mt-14 grid gap-12 lg:mt-20 lg:grid-cols-[minmax(0,42rem)_13rem] lg:justify-between">
          <div
            className={`prose prose-lg prose-slate prose-invert max-w-none prose-headings:scroll-mt-16 prose-headings:font-medium prose-h2:mt-14 prose-h2:text-3xl prose-p:text-pretty ${proseLinkClass} prose-li:marker:text-yellow-300 [&>p:first-of-type]:mt-0 [&>p:first-of-type]:text-2xl [&>p:first-of-type]:leading-snug [&>p:first-of-type]:text-white`}
          >
            <Content />
          </div>
          <aside className="hidden lg:block">
            <div className="sticky top-12">
              <TableOfContents headings={readPost(slug).headings} />
            </div>
          </aside>
        </div>

        {others.length > 0 && (
          <section
            aria-labelledby="read-next"
            className="mt-20 border-t border-slate-100/15 pt-14"
          >
            <h2 id="read-next" className="mb-8 text-3xl font-medium">
              Read Next
            </h2>
            <div className="grid gap-12">
              {others.map((other) => (
                <PostPreview key={other.slug} post={other} as="h3" />
              ))}
            </div>
          </section>
        )}
      </div>
    </Bounded>
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();
  return pageMetadata({
    title: post.title,
    description: post.description,
    path: `/blog/${post.slug}`,
    article: { publishedTime: post.date, author: post.author },
  });
}

export function generateStaticParams() {
  return posts.map((post) => ({ slug: post.slug }));
}

export const dynamicParams = false;
