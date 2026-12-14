"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";

import { settingsNav } from "@/content/app";

export default function SettingsNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Settings" className="mt-6 flex flex-wrap gap-1">
      {settingsNav.map(({ label, href }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={clsx(
              "inline-flex min-h-11 items-center rounded-full px-4 text-sm outline-none ring-yellow-300 transition-colors focus-visible:ring-2",
              active
                ? "bg-blue-200/10 text-yellow-300"
                : "text-slate-300 hover:bg-slate-100/5 hover:text-white",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
