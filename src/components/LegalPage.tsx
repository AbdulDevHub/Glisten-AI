import type { Metadata } from "next";

import Bounded from "@/components/Bounded";
import PictureCard from "@/components/PictureCard";
import TableOfContents from "@/components/articles/TableOfContents";
import PolicyPicture from "@/components/legal/PolicyPicture";
import { starPath } from "@/components/pricing/geometry";
import { articleProseClass } from "@/components/textLink";
import { formatDate } from "@/content/blog";
import { legalPages, type LegalPage as LegalPageData } from "@/content/legal";
import { readArticle } from "@/lib/article";
import { pageMetadata } from "@/lib/metadata";

export function legalMetadata(slug: LegalPageData["slug"]): Metadata {
  const page = legalPages[slug];
  return pageMetadata({
    title: page.title,
    description: page.description,
    path: `/${slug}`,
  });
}

/** Renders one legal page from src/content/legal/<slug>.mdx. */
export default async function LegalPage({
  slug,
}: {
  slug: LegalPageData["slug"];
}) {
  const page = legalPages[slug];
  const others = Object.values(legalPages).filter((other) => other !== page);
  const { default: Content } = await import(`@/content/legal/${slug}.mdx`);

  return (
    <Bounded>
      <header className="group grid w-full items-center gap-6 lg:grid-cols-2 lg:gap-14">
        <PolicyPicture
          slug={slug}
          className="mx-auto w-full max-w-xs bg-[radial-gradient(closest-side,rgba(37,99,235,0.35),transparent)] sm:max-w-sm lg:order-last lg:max-w-lg"
        />
        <div className="text-center lg:text-left">
          <h1 className="text-balance text-5xl font-medium md:text-6xl xl:text-[4.2rem] xl:leading-[1.05]">
            {page.title}
          </h1>
          <p className="mx-auto mt-6 max-w-md text-pretty text-xl text-slate-300 lg:mx-0">
            {page.description}
          </p>
          <p className="mt-4 text-slate-300">
            Last updated{" "}
            <time dateTime={page.updated}>{formatDate(page.updated)}</time>
          </p>
        </div>
      </header>

      <section
        aria-labelledby="in-short"
        className="mt-12 w-full rounded-3xl border border-slate-100/15 bg-[#0c0e20] p-6 md:p-10 lg:mt-16"
      >
        <h2 id="in-short" className="text-3xl font-medium md:text-4xl">
          In Short
        </h2>
        <ul className="mt-6 grid gap-x-12 gap-y-5 md:grid-cols-2">
          {page.inShort.map((point) => (
            <li key={point} className="flex gap-4 text-lg text-slate-200">
              <svg
                aria-hidden
                viewBox="-10 -10 20 20"
                className="mt-1 size-5 shrink-0 fill-[#ffd057]"
              >
                <path d={starPath(10)} />
              </svg>
              <span className="text-pretty">{point}</span>
            </li>
          ))}
        </ul>
        <p className="mt-7 text-slate-300">
          This is a summary to help you find your way. The full text below is
          what applies.
        </p>
      </section>

      <div className="mt-16 grid w-full gap-12 lg:grid-cols-[minmax(0,42rem)_15rem] lg:justify-between">
        <article className={`min-w-0 ${articleProseClass}`}>
          <Content />
        </article>
        <aside className="hidden lg:block">
          <div className="sticky top-8 max-h-[calc(100dvh-4rem)] overflow-y-auto pl-1">
            <TableOfContents
              title="On This Page"
              headings={readArticle("legal", slug).headings}
            />
          </div>
        </aside>
      </div>

      <h2 className="mt-24 self-start text-4xl font-medium md:text-5xl">
        Other Policies
      </h2>
      <div className="mt-8 grid w-full gap-5 md:grid-cols-2">
        {others.map((other) => (
          <PictureCard
            key={other.slug}
            as="h3"
            href={`/${other.slug}`}
            title={other.title}
            description={other.description}
            span=""
            picture={<PolicyPicture slug={other.slug} className="size-full" />}
          />
        ))}
      </div>
    </Bounded>
  );
}
