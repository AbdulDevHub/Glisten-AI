"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";

import { settingsNav } from "@/content/app";

export default function SettingsNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Settings"
      className="mt-8 flex rounded-full bg-blue-200/10 p-1 sm:w-fit"
    >
      {settingsNav.map(({ label, href }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={clsx(
              "inline-flex min-h-11 flex-auto items-center justify-center whitespace-nowrap rounded-full px-2 text-sm font-medium outline-none ring-yellow-300 transition-colors focus-visible:ring-2 sm:px-6 sm:text-base",
              active
                ? "bg-[#ffd057] text-[#0b0d24]"
                : "text-slate-200 hover:bg-blue-100/10 hover:text-white",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
