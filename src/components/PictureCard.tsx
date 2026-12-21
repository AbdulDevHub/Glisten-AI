import clsx from "clsx";
import Link from "next/link";
import type { ReactNode } from "react";

type PictureCardProps = {
  href: string;
  title: string;
  description: string;
  picture: ReactNode;
  /** How many of the grid's 12 columns it takes, e.g. `lg:col-span-4`. */
  span: string;
  as?: "h2" | "h3";
};

/** A card with a picture on top; all of it is one link. */
export default function PictureCard({
  href,
  title,
  description,
  picture,
  span,
  as: Heading = "h2",
}: PictureCardProps) {
  return (
    <article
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
        <Heading className="text-2xl font-medium">
          <Link
            href={href}
            className="outline-none transition-colors after:absolute after:inset-0 group-hover:text-yellow-200"
          >
            {title}
          </Link>
        </Heading>
        <p className="mt-2 text-pretty text-slate-300">{description}</p>
      </div>
    </article>
  );
}
