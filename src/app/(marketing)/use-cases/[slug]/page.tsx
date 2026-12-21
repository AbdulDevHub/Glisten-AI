import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PiArrowLeftBold } from "react-icons/pi";

import Bounded from "@/components/Bounded";
import ButtonLink from "@/components/ButtonLink";
import Notice from "@/components/Notice";
import StarGrid from "@/components/StarGrid";
import Constellation from "@/components/use-cases/Constellation";
import RoundCost, { roundCredits } from "@/components/use-cases/RoundCost";
import Workflow from "@/components/use-cases/Workflow";
import { plans } from "@/content/pricing";
import { getUseCase, useCases } from "@/content/use-cases";
import { PRO, TEAM } from "@/lib/billing/costs";
import { pageMetadata } from "@/lib/metadata";

type Props = { params: Promise<{ slug: string }> };

const COVER_SKY =
  "bg-[radial-gradient(60%_80%_at_50%_45%,rgba(59,130,246,0.34),transparent),linear-gradient(#141735,#0a0c1e)]";

export default async function UseCasePage({ params }: Props) {
  const { slug } = await params;
  const page = getUseCase(slug);
  if (!page) notFound();
  const plan = plans.find(({ id }) => id === page.plan.id);
  const others = useCases.filter((other) => other !== page);

  return (
    <Bounded as="article">
      <header className="relative grid w-full items-center gap-12 lg:grid-cols-2">
        <StarGrid />
        <div>
          <Link
            href="/use-cases"
            className="-ml-1 inline-flex min-h-11 items-center gap-2 rounded px-1 text-slate-300 outline-none ring-yellow-300 transition-colors hover:text-yellow-200 focus-visible:ring-2"
          >
            <PiArrowLeftBold aria-hidden />
            All Use Cases
          </Link>
          <h1 className="mt-4 text-balance text-5xl font-medium md:text-7xl">
            {page.title}
          </h1>
          <p className="mt-6 max-w-xl text-pretty text-xl text-slate-300">
            {page.description}
          </p>
        </div>
        <Image
          src={page.image.src}
          alt={page.image.alt}
          width={page.image.width}
          height={page.image.height}
          sizes="(min-width: 1024px) 576px, 100vw"
          preload
          className="relative aspect-[3/2] w-full rounded-3xl border border-slate-100/15 object-cover shadow-[0_40px_120px_-30px_rgba(59,130,246,0.6)]"
        />
      </header>

      <section
        aria-labelledby="problem"
        className="mt-20 grid w-full gap-4 lg:mt-28 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-12"
      >
        <h2 id="problem" className="text-2xl font-medium lg:pt-1">
          The Problem
        </h2>
        <p className="text-pretty text-2xl leading-snug md:text-3xl md:leading-snug">
          {page.problem}
        </p>
      </section>

      <section aria-labelledby="workflow" className="mt-20 w-full lg:mt-28">
        <h2
          id="workflow"
          className="text-balance text-center text-5xl font-medium md:text-7xl"
        >
          The Workflow
        </h2>
        <Workflow steps={page.steps} />
        {page.note && (
          <p className="mx-auto mt-12 max-w-xl text-balance text-center text-lg text-slate-300">
            {page.note}
          </p>
        )}
      </section>

      {plan && (
        <section
          aria-labelledby="plan"
          className="mt-20 grid w-full gap-10 rounded-3xl border border-slate-100/15 bg-[#0c0e20] bg-[radial-gradient(60%_120%_at_20%_0%,rgba(59,130,246,0.28),transparent)] p-6 sm:p-10 lg:mt-28 lg:grid-cols-2 lg:gap-16 lg:p-14"
        >
          <div>
            <h2 id="plan" className="text-3xl font-medium md:text-5xl">
              Which Plan Fits
            </h2>
            <p className="mt-5 text-pretty text-lg text-slate-300">
              {page.plan.text}
            </p>
            <ButtonLink href="/pricing" className="mt-7 min-h-11 items-center">
              Compare the plans
            </ButtonLink>
          </div>
          <div className="lg:border-l lg:border-slate-100/15 lg:pl-16">
            <p className="flex flex-wrap items-baseline gap-x-3">
              <span className="text-2xl font-medium">{plan.name}</span>
              <span className="text-5xl font-medium">{plan.price}</span>
              <span className="text-slate-300">{plan.period}</span>
            </p>
            <RoundCost runs={page.runs} className="mt-7 text-lg font-medium" />
            <p className="mt-3 text-pretty text-slate-300">
              {plan.id === "byok"
                ? `That’s on hosted credits: Pro’s ${PRO.monthlyCredits} cover ${Math.floor(PRO.monthlyCredits / roundCredits(page.runs))} rounds a month. On your own key, a round uses none.`
                : `Each seat adds enough credits for ${Math.floor(TEAM.monthlyCredits / roundCredits(page.runs))} rounds a month to the team’s pool.`}
            </p>
          </div>
        </section>
      )}

      <section aria-labelledby="others" className="mt-20 w-full lg:mt-28">
        <h2 id="others" className="text-3xl font-medium">
          Other Use Cases
        </h2>
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          {others.map(({ slug, title, description, cover }) => (
            <div
              key={slug}
              className="group relative grid items-center gap-5 rounded-3xl outline-none ring-yellow-300 has-[a:focus-visible]:ring-2 sm:grid-cols-[11rem_minmax(0,1fr)]"
            >
              <div
                className={`overflow-hidden rounded-3xl border border-slate-100/15 transition-[border-color,box-shadow] duration-300 group-hover:border-yellow-200/60 group-hover:shadow-[0_24px_70px_-24px_rgba(255,208,87,0.5)] ${COVER_SKY}`}
              >
                <Constellation cover={cover} className="w-full" />
              </div>
              <div>
                <h3 className="text-2xl font-medium">
                  <Link
                    href={`/use-cases/${slug}`}
                    className="outline-none transition-colors after:absolute after:inset-0 group-hover:text-yellow-200"
                  >
                    {title}
                  </Link>
                </h3>
                <p className="mt-2 text-pretty text-slate-300">{description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <Notice>
        This is an example of how Glisten can be used, not a customer story. It
        is still in development.
      </Notice>
    </Bounded>
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = getUseCase(slug);
  if (!page) notFound();

  return pageMetadata({
    title: `${page.title} · Use Cases`,
    description: page.metaDescription,
    path: `/use-cases/${slug}`,
  });
}

export function generateStaticParams() {
  return useCases.map((useCase) => ({ slug: useCase.slug }));
}

export const dynamicParams = false;
