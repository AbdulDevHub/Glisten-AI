import Link from "next/link";

import StarGrid from "@/components/StarGrid";
import WordMark from "@/components/WordMark";
import ErrorDigits from "@/components/errors/ErrorDigits";

export const primaryActionClass =
  "inline-flex min-h-12 items-center rounded-full bg-[#ffd057] px-6 text-lg font-medium text-slate-950 outline-none ring-yellow-300 ring-offset-2 ring-offset-[#070815] transition-colors hover:bg-yellow-200 focus-visible:ring-2";

export const secondaryActionClass =
  "inline-flex min-h-12 items-center rounded-full border border-blue-100/20 bg-[#0c0e20] px-6 text-lg text-blue-200 outline-none ring-yellow-300 transition-colors hover:border-yellow-200/40 hover:text-yellow-300 focus-visible:ring-2";

/** A full-page message, for 404s and crashes. */
export default function ErrorScreen({
  code,
  title,
  children,
  actions,
}: {
  code: "404" | "500";
  title: string;
  children: React.ReactNode;
  actions: React.ReactNode;
}) {
  return (
    <main className="group relative isolate flex min-h-dvh flex-col overflow-hidden px-4 py-6 md:px-6">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 grid place-items-center bg-[radial-gradient(45%_45%_at_50%_42%,rgba(37,99,235,0.3),transparent)]"
      >
        <StarGrid />
      </div>
      <Link
        href="/"
        aria-label="Glisten AI home"
        className="mx-auto block w-fit rounded outline-none ring-yellow-300 ring-offset-4 ring-offset-[#070815] focus-visible:ring-2"
      >
        <WordMark />
      </Link>
      <div className="m-auto w-full max-w-2xl py-8 text-center">
        <ErrorDigits code={code} />
        <h1 className="mt-6 text-balance text-4xl font-medium md:text-5xl">
          {title}
        </h1>
        <div className="mx-auto mt-4 max-w-md text-pretty text-lg text-slate-300">
          {children}
        </div>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {actions}
        </div>
      </div>
    </main>
  );
}
