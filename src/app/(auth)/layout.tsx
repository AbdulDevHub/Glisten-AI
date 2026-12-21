import Link from "next/link";

import WordMark from "@/components/WordMark";

/** Sign-in pages: one full screen, with only the logo from the site's menu. */
export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <main className="relative isolate overflow-hidden px-4 md:px-6">
      <div className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col">
        <Link
          href="/"
          aria-label="Glisten AI home"
          className="mt-6 block w-fit rounded outline-none ring-yellow-300 ring-offset-4 ring-offset-[#070815] focus-visible:ring-2"
        >
          <WordMark />
        </Link>
        {children}
      </div>
    </main>
  );
}
