import Link from "next/link";

import StarGrid from "@/components/StarGrid";
import WordMark from "@/components/WordMark";

/** A full-page message over the star grid, for 404s and crashes. */
export default function ErrorScreen({
  code,
  title,
  children,
  actions,
}: {
  code: string;
  title: string;
  children: React.ReactNode;
  actions: React.ReactNode;
}) {
  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden px-4 py-12">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-24 grid place-items-center"
      >
        <StarGrid />
      </div>
      <div className="relative w-full max-w-lg text-center">
        <Link
          href="/"
          aria-label="Glisten AI home"
          className="mx-auto mb-10 block w-fit"
        >
          <WordMark />
        </Link>
        <p className="bg-gradient-to-b from-yellow-100 to-yellow-500 bg-clip-text text-7xl font-medium text-transparent sm:text-8xl">
          {code}
        </p>
        <h1 className="mt-4 text-balance text-3xl font-medium sm:text-4xl">
          {title}
        </h1>
        <div className="mx-auto mt-4 max-w-md text-pretty text-slate-300">
          {children}
        </div>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {actions}
        </div>
      </div>
    </main>
  );
}
