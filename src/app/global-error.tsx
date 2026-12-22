"use client";

import "./globals.css";

/**
 * Replaces the root layout when it crashes, so it brings its own document and
 * styles. Kept free of other components in case one of them is the cause.
 */
export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html lang="en">
      {/* The site font is set by the layout this replaces. */}
      <body
        className="grid min-h-dvh place-items-center bg-[#070815] px-4 text-center text-white"
        style={{ fontFamily: "system-ui, sans-serif" }}
      >
        <title>Something Went Wrong · Glisten AI</title>
        <main className="max-w-md">
          <p className="text-9xl font-medium leading-none">500</p>
          <h1 className="mt-6 text-4xl font-medium">Something Went Wrong</h1>
          <p className="mt-4 text-lg text-slate-300">
            Glisten AI couldn&apos;t load. Try again, or come back in a minute.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <button
              type="button"
              onClick={retry}
              className="min-h-12 rounded-full bg-[#ffd057] px-6 text-lg font-medium text-slate-950 hover:bg-yellow-200"
            >
              Try again
            </button>
            {/* A plain link: a full reload is the point here. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/"
              className="inline-flex min-h-12 items-center rounded-full border border-blue-100/20 bg-[#0c0e20] px-6 text-lg text-blue-200 hover:border-yellow-200/40 hover:text-yellow-300"
            >
              Back to home
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
