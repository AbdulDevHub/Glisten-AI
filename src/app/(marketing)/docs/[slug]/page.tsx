import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PiArrowLeftBold, PiArrowRightBold } from "react-icons/pi";

import Bounded from "@/components/Bounded";
import Notice from "@/components/Notice";
import StarGrid from "@/components/StarGrid";
import TableOfContents from "@/components/articles/TableOfContents";
import DocsNav from "@/components/docs/DocsNav";
import { articleProseClass } from "@/components/textLink";
import { docs, getDoc, type DocEntry } from "@/content/docs";
import { readArticle } from "@/lib/article";
import { pageMetadata } from "@/lib/metadata";

type Props = { params: Promise<{ slug: string }> };

export default async function DocPage({ params }: Props) {
  const { slug } = await params;
  const doc = getDoc(slug);
  if (!doc) notFound();
  const index = docs.indexOf(doc);
  const { default: Content } = await import(`@/content/docs/${slug}.mdx`);

  return (
    <Bounded>
      <div className="relative grid w-full gap-6 lg:grid-cols-[13rem_minmax(0,42rem)] lg:justify-between lg:gap-12 xl:grid-cols-[13rem_minmax(0,42rem)_13rem] xl:gap-8">
        <StarGrid />
        <DocsNav current={slug} />
        <article className="min-w-0">
          <h1 className="text-balance text-5xl font-medium md:text-6xl">
            {doc.title}
          </h1>
          <p className="mt-5 text-pretty text-xl text-slate-300">
            {doc.description}
          </p>
          <Notice />
          <div className={`mt-12 ${articleProseClass}`}>
            <Content />
          </div>
          <nav
            aria-label="More guides"
            className="mt-16 grid gap-4 border-t border-slate-100/15 pt-10 sm:grid-cols-2"
          >
            <Neighbour doc={docs[index - 1]} />
            <Neighbour doc={docs[index + 1]} next />
          </nav>
        </article>
        <aside className="hidden xl:block">
          <div className="sticky top-12">
            <TableOfContents
              title="In This Guide"
              headings={readArticle("docs", slug).headings}
            />
          </div>
        </aside>
      </div>
    </Bounded>
  );
}

/** The guide before or after this one. */
function Neighbour({ doc, next }: { doc?: DocEntry; next?: boolean }) {
  if (!doc) return null;
  return (
    <Link
      href={`/docs/${doc.slug}`}
      className={`group rounded-2xl border border-slate-100/15 bg-[#0c0e20] p-5 outline-none ring-yellow-300 transition-colors hover:border-yellow-200/60 focus-visible:ring-2 ${next ? "sm:col-start-2 sm:text-right" : ""}`}
    >
      <span
        className={`flex items-center gap-2 text-sm text-slate-400 ${next ? "sm:justify-end" : ""}`}
      >
        {next ? (
          <>
            Next
            <PiArrowRightBold aria-hidden />
          </>
        ) : (
          <>
            <PiArrowLeftBold aria-hidden />
            Previous
          </>
        )}
      </span>
      <span className="mt-1 block text-xl font-medium transition-colors group-hover:text-yellow-200">
        {doc.title}
      </span>
    </Link>
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const doc = getDoc(slug);
  if (!doc) notFound();
  return pageMetadata({
    title: `${doc.title} · Docs`,
    description: doc.description,
    path: `/docs/${doc.slug}`,
  });
}

export function generateStaticParams() {
  return docs.map((doc) => ({ slug: doc.slug }));
}

export const dynamicParams = false;
