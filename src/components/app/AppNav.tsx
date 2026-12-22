"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import type { IconType } from "react-icons";
import {
  PiFolders,
  PiGearSix,
  PiMagicWand,
  PiMagnifyingGlass,
  PiSquaresFour,
} from "react-icons/pi";

import { appNav } from "@/content/app";

const ICONS: Record<(typeof appNav)[number]["href"], IconType> = {
  "/app": PiSquaresFour,
  "/app/projects": PiFolders,
  "/app/critic": PiMagnifyingGlass,
  "/app/generator": PiMagicWand,
  "/app/settings": PiGearSix,
};

/** App sidebar links: a row of icons on phones, a column on larger screens. */
export default function AppNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="App">
      <ul className="grid grid-cols-5 gap-1 md:grid-cols-1">
        {appNav.map((item) => {
          const Icon = ICONS[item.href];
          const active =
            item.href === "/app"
              ? pathname === "/app"
              : pathname.startsWith(item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={clsx(
                  "flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-xs outline-none ring-yellow-300 transition-colors focus-visible:ring-2 md:min-h-11 md:flex-row md:justify-start md:gap-2.5 md:px-3 md:text-base",
                  active
                    ? "bg-blue-200/10 text-yellow-300"
                    : "text-slate-300 hover:bg-slate-100/5 hover:text-white",
                )}
              >
                <Icon aria-hidden className="size-6 shrink-0 md:size-5" />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
