import clsx from "clsx";

import { starPath } from "@/components/pricing/geometry";

/** A bright star with long thin rays: the one in the logo, seen in the sky. */
export default function Glint({ className }: { className?: string }) {
  return (
    <span aria-hidden className={clsx("block aspect-square", className)}>
      <span className="absolute inset-0 bg-[radial-gradient(closest-side,rgba(255,226,150,0.5),rgba(255,208,87,0.16)_38%,transparent)]" />
      <svg viewBox="-100 -100 200 200" className="absolute inset-0 size-full">
        <path
          d="M0-98 2.2 0 0 98-2.2 0ZM-98 0 0-2.2 98 0 0 2.2Z"
          className="glint-rays fill-[#fff3cf]"
        />
        <path d={starPath(52)} className="fill-[#ffd057]" />
      </svg>
    </span>
  );
}
