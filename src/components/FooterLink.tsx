"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import HoverStar from "@/components/HoverStar";
import type { LinkItem } from "@/content/types";

/** A star turns into place beside the link, and stays there on its own pages. */
export default function FooterLink({ label, href }: LinkItem) {
  const pathname = usePathname();
  const inside = pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      aria-current={pathname === href ? "page" : inside || undefined}
      className="group inline-flex min-h-11 items-center rounded pr-7 text-slate-300 outline-none ring-yellow-300 transition-colors duration-200 hover:text-yellow-200 focus-visible:text-yellow-200 focus-visible:ring-2 aria-[current]:text-yellow-200"
    >
      <HoverStar className="size-3.5" />
      <span className="transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-[1.375rem] group-focus-visible:translate-x-[1.375rem] group-aria-[current]:translate-x-[1.375rem] motion-reduce:transition-none">
        {label}
      </span>
    </Link>
  );
}
