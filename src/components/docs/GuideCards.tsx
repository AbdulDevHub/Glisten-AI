import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import KeyScene from "@/components/pricing/KeyScene";
import { discPoints, starPath } from "@/components/pricing/geometry";
import { docs, type DocSlug } from "@/content/docs";
import { images } from "@/content/images";
import { PRO } from "@/lib/billing/costs";

const EASE =
  "transition duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none";

/** Each guide's picture and how many of the 12 columns its card takes. */
const CARDS: Record<DocSlug, { span: string; picture: ReactNode }> = {
  "getting-started": { span: "lg:col-span-4", picture: <Steps /> },
  critic: { span: "lg:col-span-8", picture: <Critique /> },
  generator: { span: "lg:col-span-8", picture: <Generation /> },
  credits: { span: "lg:col-span-4", picture: <Credits /> },
  byok: { span: "lg:col-span-6", picture: <Key /> },
  faq: { span: "lg:col-span-6", picture: <Question /> },
};

/** Every guide as a card with a picture of what it's about. */
export default function GuideCards() {
  return (
    <div className="grid w-full gap-5 lg:grid-cols-12">
      {docs.map(({ slug, title, description }) => {
        const { span, picture } = CARDS[slug];
        return (
          <article
            key={slug}
            data-card="0"
            className={clsx(
              "group relative flex flex-col overflow-hidden rounded-3xl border border-slate-100/15 bg-[#0c0e20] ring-yellow-300 transition-[border-color,box-shadow] duration-300 hover:border-yellow-200/60 hover:shadow-[0_24px_70px_-24px_rgba(255,208,87,0.5)] has-[a:focus-visible]:ring-2",
              span,
            )}
          >
            <div
              aria-hidden
              className="relative h-72 overflow-hidden bg-[radial-gradient(80%_100%_at_50%_30%,rgba(59,130,246,0.3),transparent)] lg:h-80"
            >
              {picture}
            </div>
            <div className="border-t border-slate-100/10 p-6 md:p-7">
              <h2 className="text-2xl font-medium">
                <Link
                  href={`/docs/${slug}`}
                  className="outline-none transition-colors after:absolute after:inset-0 group-hover:text-yellow-200"
                >
                  {title}
                </Link>
              </h2>
              <p className="mt-2 text-pretty text-slate-300">{description}</p>
            </div>
          </article>
        );
      })}
    </div>
  );
}

const STEPS = [
  "Pick a plan",
  "Create a project",
  "Run a critique",
  "Fix with AI",
  "Export",
];

/** The guide's five steps, lit one after another on hover. */
function Steps() {
  return (
    <ul className="flex h-full flex-col justify-center px-8">
      {STEPS.map((step, i) => (
        <li
          key={step}
          className="relative flex h-12 items-center gap-4 text-lg before:absolute before:left-3 before:top-0 before:h-full before:w-px before:-translate-x-1/2 before:bg-blue-200/30 first:before:top-1/2 first:before:h-1/2 last:before:h-1/2"
        >
          <svg
            viewBox="-16 -16 32 32"
            style={{ transitionDelay: `${i * 70}ms` }}
            className={clsx(
              "relative size-6 shrink-0 group-hover:rotate-90 group-hover:scale-125 group-hover:fill-[#ffd057]",
              EASE,
              i === 0 ? "fill-[#ffd057]" : "fill-blue-100",
            )}
          >
            <path d={starPath(16)} />
          </svg>
          {step}
        </li>
      ))}
    </ul>
  );
}

const SCREEN =
  "absolute rounded-xl border border-slate-100/20 shadow-[0_20px_60px_rgba(0,0,0,0.6)]";

function Critique() {
  return (
    <Image
      src={images.hero.src}
      alt=""
      // Its top edge is in sight when the page opens.
      loading="eager"
      width={images.hero.width}
      height={images.hero.height}
      sizes="(min-width: 1024px) 620px, (min-width: 640px) 80vw, 160vw"
      className={clsx(
        SCREEN,
        "left-6 top-6 w-[165%] max-w-none group-hover:-translate-y-2 sm:left-[10%] sm:w-[80%]",
        EASE,
      )}
    />
  );
}

/** The code, with the page it makes in front. They part on hover. */
function Generation() {
  return (
    <>
      <Image
        src={images.showcase.src}
        alt=""
        width={images.showcase.width}
        height={images.showcase.height}
        sizes="(min-width: 1024px) 480px, 85vw"
        className={clsx(
          SCREEN,
          "left-[5%] top-6 w-[85%] max-w-none group-hover:-translate-x-2 group-hover:-rotate-1 sm:w-[62%]",
          EASE,
        )}
      />
      <Image
        src={images.bentoGenerate.src}
        alt=""
        width={images.bentoGenerate.width}
        height={images.bentoGenerate.height}
        sizes="(min-width: 1024px) 450px, 80vw"
        className={clsx(
          SCREEN,
          "right-[5%] top-24 w-[80%] max-w-none group-hover:-translate-y-2 group-hover:translate-x-2 group-hover:rotate-1 sm:top-20 sm:w-[58%]",
          EASE,
        )}
      />
    </>
  );
}

/** A month on Pro, one star per credit. */
function Credits() {
  return (
    <svg
      viewBox="-100 -100 200 200"
      className="size-full p-5 transition-transform duration-1000 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:rotate-45 motion-reduce:transition-none"
    >
      {discPoints(PRO.monthlyCredits, 92).map(({ x, y }, i) => (
        <path
          key={i}
          d={starPath(i % 5 ? 4.6 : 6.4)}
          transform={`translate(${x} ${y})`}
          className={i % 5 ? "fill-[#ffd057]" : "fill-blue-100"}
        />
      ))}
    </svg>
  );
}

function Key() {
  return (
    <div className="mx-auto h-full max-w-md px-6 py-4">
      <KeyScene provider="claude" />
    </div>
  );
}

const HOOK = [
  [58, 68],
  [70, 40],
  [100, 28],
  [132, 40],
  [140, 70],
  [122, 96],
  [101, 114],
  [100, 142],
];
const QUESTIONS = [
  "Who can see my uploads?",
  "How accurate is the critic?",
  "Can I use generated code commercially?",
];

/** A question mark as a constellation, with three questions from the guide. */
function Question() {
  return (
    <div className="grid h-full grid-cols-[2fr_3fr] items-center gap-4 px-6">
      <svg viewBox="40 10 120 180" className="h-60 w-full">
        <path
          d={`M${HOOK.map((point) => point.join(" ")).join("L")}`}
          fill="none"
          className="stroke-blue-200/50"
        />
        <path
          d={`M${HOOK.map((point) => point.join(" ")).join("L")}`}
          fill="none"
          pathLength={1}
          strokeWidth="1.6"
          strokeLinecap="round"
          className="cover-beam stroke-yellow-200"
        />
        {HOOK.map(([x, y]) => (
          <path
            key={`${x},${y}`}
            d={starPath(7)}
            transform={`translate(${x} ${y})`}
            className="fill-blue-100"
          />
        ))}
        <path
          d={starPath(15)}
          transform="translate(100 172)"
          className="fill-[#ffd057]"
        />
      </svg>
      <ul className="grid gap-3 text-sm sm:text-base">
        {QUESTIONS.map((question, i) => (
          <li
            key={question}
            style={{ transitionDelay: `${i * 60}ms` }}
            className={clsx(
              "w-fit rounded-2xl rounded-bl-sm border border-slate-100/15 bg-[#161a38] px-4 py-2.5 group-hover:translate-x-2",
              EASE,
            )}
          >
            {question}
          </li>
        ))}
      </ul>
    </div>
  );
}
