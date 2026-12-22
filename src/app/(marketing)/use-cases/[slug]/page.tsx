import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PiArrowLeftBold } from "react-icons/pi";

import Bounded from "@/components/Bounded";
import ButtonLink from "@/components/ButtonLink";
import Notice from "@/components/Notice";
import Sky from "@/components/Sky";
import { displayClass } from "@/components/type";
import Constellation from "@/components/use-cases/Constellation";
import RoundCost, { roundCredits } from "@/components/use-cases/RoundCost";
import Workflow from "@/components/use-cases/Workflow";
import { plans } from "@/content/pricing";
import { getUseCase, useCases } from "@/content/use-cases";
import { PRO, TEAM } from "@/lib/billing/costs";
import { pageMetadata } from "@/lib/metadata";

type Props = { params: Promise<{ slug: string }> };

export default async function UseCasePage({ params }: Props) {
  const { slug } = await params;
  const page = getUseCase(slug);
  if (!page) notFound();
  const plan = plans.find(({ id }) => id === page.plan.id);
  const others = useCases.filter((other) => other !== page);

  return (
    <article>
      <header className="relative isolate -mt-24 px-4 pb-44 pt-32 md:px-6 md:pb-60 md:pt-36">
        <Sky hour="dusk" star={null} className="h-full" />
        <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1.35fr_1fr]">
          <div>
            <Link
              href="/use-cases"
              className="-ml-1 inline-flex min-h-11 items-center gap-2 rounded px-1 text-slate-100 outline-none ring-yellow-300 transition-colors hover:text-yellow-200 focus-visible:ring-2"
            >
              <PiArrowLeftBold aria-hidden />
              All Use Cases
            </Link>
            <h1 className={`mt-4 ${displayClass}`}>{page.title}</h1>
            <p className="mt-6 max-w-xl text-pretty text-xl text-slate-100 md:text-2xl">
              {page.description}
            </p>
          </div>
          <Constellation
            cover={page.cover}
            className="mx-auto w-full max-w-md bg-[radial-gradient(closest-side,rgba(147,170,255,0.25),transparent)] lg:max-w-none lg:scale-125"
          />
        </div>
      </header>

      <Bounded as="div" className="md:!pt-6">
        <section
          aria-labelledby="problem"
          className="grid w-full items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:gap-16"
        >
          <Image
            src={page.image.src}
            alt={page.image.alt}
            width={page.image.width}
            height={page.image.height}
            sizes="(min-width: 1024px) 500px, 100vw"
            className="aspect-[4/3] w-full rounded-3xl object-cover"
          />
          <div>
            <h2
              id="problem"
              className="text-balance text-4xl font-medium leading-none tracking-[-0.03em] md:text-6xl"
            >
              The Problem
            </h2>
            <p className="mt-6 text-pretty text-xl leading-snug text-slate-200 md:text-2xl md:leading-snug">
              {page.problem}
            </p>
          </div>
        </section>

        <section aria-labelledby="workflow" className="mt-20 w-full lg:mt-28">
          <h2
            id="workflow"
            className="text-balance text-center text-5xl font-medium leading-none tracking-[-0.03em] md:text-7xl"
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
              <ButtonLink
                href="/pricing"
                className="mt-7 min-h-11 items-center"
              >
                Compare the plans
              </ButtonLink>
            </div>
            <div className="lg:border-l lg:border-slate-100/15 lg:pl-16">
              <p className="flex flex-wrap items-baseline gap-x-3">
                <span className="text-2xl font-medium">{plan.name}</span>
                <span className="text-5xl font-medium">{plan.price}</span>
                <span className="text-slate-300">{plan.period}</span>
              </p>
              <RoundCost
                runs={page.runs}
                className="mt-7 text-lg font-medium"
              />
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
                <div className="overflow-hidden rounded-3xl bg-[linear-gradient(#3b2468,#96416f_60%,#ee8560)]">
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
                  <p className="mt-2 text-pretty text-slate-300">
                    {description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <Notice>
          This is an example of how Glisten can be used, not a customer story.
          It is still in development.
        </Notice>
      </Bounded>
    </article>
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
