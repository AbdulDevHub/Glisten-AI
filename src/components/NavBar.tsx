"use client";

import { useState } from "react";
import Link from "next/link";
import type { NavItem } from "@/content/types";
import ButtonLink from "@/components/ButtonLink";
import HoverStar from "@/components/HoverStar";
import WordMark from "@/components/WordMark";
import { MdMenu, MdClose } from "react-icons/md";
import clsx from "clsx";
import { usePathname } from "next/navigation";

type NavBarProps = {
  navigation: NavItem[];
};

export default function NavBar({ navigation }: NavBarProps) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <nav className="md-:py-6 px-4 py-4 md:px-6" aria-label="Main">
      <div className="mx-auto flex max-w-6xl flex-col justify-between py-2 font-medium text-white md:flex-row md:items-center">
        <div className="flex items-center justify-between">
          <Link href="/" className="z-50" onClick={() => setOpen(false)}>
            <WordMark />
            <span className="sr-only">Glisten.ai Home Page</span>
          </Link>

          <button
            type="button"
            className="block p-2 text-3xl text-white md:hidden"
            aria-expanded={open}
            onClick={() => setOpen(true)}
          >
            <MdMenu />
            <span className="sr-only">Open menu</span>
          </button>
        </div>

        {/* Mobile Nav. Closed, it is cut to nothing, not moved off the side:
            some phones widen the page to fit what is out there. */}
        <div
          data-open={open || undefined}
          className={clsx(
            "phone-menu fixed bottom-0 left-0 right-0 top-0 z-40 flex flex-col items-end bg-[#070815] pr-4 pt-14 transition-[clip-path,visibility] duration-300 ease-in-out motion-reduce:transition-none md:hidden",
            open
              ? "[clip-path:inset(0)]"
              : "invisible [clip-path:inset(0_0_0_100%)]",
          )}
        >
          <button
            type="button"
            className="fixed right-4 top-4 mb-4 block p-2 text-3xl text-white md:hidden"
            aria-expanded={open}
            onClick={() => setOpen(false)}
          >
            <MdClose />
            <span className="sr-only">Close menu</span>
          </button>

          <div className="grid justify-items-end gap-8">
            {navigation.map((item) => {
              if (item.cta) {
                return (
                  <ButtonLink
                    key={item.label}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={
                      pathname.includes(item.href) ? "page" : undefined
                    }
                  >
                    {item.label}
                  </ButtonLink>
                );
              }
              return (
                <Link
                  key={item.label}
                  className="group relative block rounded px-3 text-3xl outline-none ring-yellow-300 transition-colors duration-200 first:mt-8 hover:text-yellow-200 focus-visible:text-yellow-200 focus-visible:ring-2 aria-[current]:text-yellow-200"
                  href={item.href}
                  onClick={() => setOpen(false)}
                  aria-current={
                    pathname.includes(item.href) ? "page" : undefined
                  }
                >
                  <HoverStar className="-left-4 top-2.5 size-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Desktop Nav */}
        <ul className="hidden gap-6 md:flex">
          {navigation.map((item) => {
            if (item.cta) {
              return (
                <li key={item.label}>
                  <ButtonLink
                    href={item.href}
                    aria-current={
                      pathname.includes(item.href) ? "page" : undefined
                    }
                  >
                    {item.label}
                  </ButtonLink>
                </li>
              );
            }

            return (
              <li key={item.label}>
                <Link
                  href={item.href}
                  className="group relative inline-flex min-h-11 items-center rounded outline-none ring-yellow-300 transition-colors duration-200 hover:text-yellow-200 focus-visible:text-yellow-200 focus-visible:ring-2 aria-[current]:text-yellow-200"
                  aria-current={
                    pathname.includes(item.href) ? "page" : undefined
                  }
                >
                  {item.label}
                  <HoverStar className="bottom-0 left-1/2 size-2.5 -translate-x-1/2" />
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
