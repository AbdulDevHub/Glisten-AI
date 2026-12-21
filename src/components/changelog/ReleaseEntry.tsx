import clsx from "clsx";
import Image from "next/image";

import ButtonLink from "@/components/ButtonLink";
import { formatDate } from "@/content/blog";
import type { ChangeKind, Release } from "@/content/changelog";

import Patch from "./Patch";

const kinds: Record<ChangeKind, string> = {
  New: "bg-yellow-200/10 text-yellow-200",
  Better: "bg-blue-300/10 text-blue-200",
  Fixed: "bg-emerald-300/10 text-emerald-200",
};

/** A release: its patch sewn on the thread, and what changed. */
export default function ReleaseEntry({ release }: { release: Release }) {
  const { slug, date, title, summary, changes, link, image } = release;
  return (
    <li
      id={slug}
      className="group/entry relative grid scroll-mt-6 gap-6 pb-16 last:pb-0 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-14 lg:pb-20"
    >
      {/* The thread to the next patch. */}
      <span
        aria-hidden
        className="absolute bottom-0 left-[6.5rem] top-0 hidden border-l-2 border-dashed border-blue-200/25 group-first/entry:top-24 group-last/entry:hidden lg:block"
      />
      <Patch
        release={release}
        named
        className="patch-sew relative w-36 drop-shadow-[0_14px_24px_rgba(0,0,0,0.6)] lg:w-52"
      />
      <article className="rounded-3xl border border-slate-100/15 bg-[#0c0e20] p-6 transition-[border-color,box-shadow] duration-500 group-target/entry:border-yellow-200/60 group-target/entry:shadow-[0_24px_70px_-24px_rgba(255,208,87,0.5)] motion-reduce:transition-none md:p-8">
        <time dateTime={date} className="text-slate-300">
          {formatDate(date)}
        </time>
        <h3 className="mt-2 text-balance text-3xl font-medium md:text-4xl">
          {title}
        </h3>
        <p className="mt-3 max-w-2xl text-pretty text-lg text-slate-300">
          {summary}
        </p>
        {image && (
          <Image
            src={image.src}
            alt={image.alt}
            width={image.width}
            height={image.height}
            sizes="(min-width: 1024px) 800px, 100vw"
            className="mt-6 max-h-[26rem] w-full rounded-2xl border border-slate-100/15 bg-[#070815] object-cover object-top"
          />
        )}
        <ul className="mt-6 grid gap-4">
          {changes.map(({ kind, text }) => (
            <li
              key={text}
              className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-baseline gap-4"
            >
              <span
                className={clsx(
                  "rounded-full px-2 py-0.5 text-center text-base font-medium",
                  kinds[kind],
                )}
              >
                {kind}
              </span>
              <span className="text-pretty text-lg text-slate-200">{text}</span>
            </li>
          ))}
        </ul>
        {link && (
          <ButtonLink href={link.href} className="mt-7 min-h-11 items-center">
            {link.label}
          </ButtonLink>
        )}
      </article>
    </li>
  );
}
