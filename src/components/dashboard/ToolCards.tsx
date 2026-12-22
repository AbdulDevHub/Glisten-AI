import Link from "next/link";

import { starPath } from "@/components/pricing/geometry";

const cardClass =
  "group relative flex min-h-44 items-center justify-between gap-4 overflow-hidden rounded-[2rem] p-6 outline-none ring-yellow-300 ring-offset-4 ring-offset-[#070815] transition-transform duration-200 hover:-translate-y-1 focus-visible:ring-2 motion-reduce:transition-none motion-reduce:hover:translate-y-0 md:p-7";
const artClass =
  "w-32 shrink-0 transition-transform duration-300 group-hover:rotate-[-4deg] group-hover:scale-105 motion-reduce:transition-none max-[400px]:w-24";

/** The two things to start from here. */
export default function ToolCards() {
  return (
    <ul className="grid gap-4 lg:grid-cols-2">
      <li>
        <Link href="/app/critic" className={`${cardClass} bg-[#ffd057]`}>
          <span className="text-[#0b0d24]">
            <span className="block text-balance text-2xl font-medium leading-tight tracking-[-0.02em] md:text-3xl">
              Critique a Design
            </span>
            <span className="mt-2 block text-pretty">
              Upload a screenshot or paste a URL.
            </span>
          </span>
          <CritiqueArt />
        </Link>
      </li>
      <li>
        <Link
          href="/app/generator"
          className={`${cardClass} bg-[linear-gradient(150deg,#2a3bc0,#5a3bb0)]`}
        >
          <span>
            <span className="block text-balance text-2xl font-medium leading-tight tracking-[-0.02em] md:text-3xl">
              Generate a Component
            </span>
            <span className="mt-2 block text-pretty text-blue-50">
              Describe it, or start from a critique.
            </span>
          </span>
          <GenerateArt />
        </Link>
      </li>
    </ul>
  );
}

/** A page with a flaw pinned on it. */
function CritiqueArt() {
  return (
    <svg aria-hidden viewBox="0 0 130 110" className={artClass}>
      <rect x="6" y="12" width="112" height="86" rx="12" fill="#0b0d24" />
      <g fill="#ffd057">
        <rect x="20" y="28" width="46" height="9" rx="4.5" />
        <rect x="20" y="44" width="34" height="5" rx="2.5" opacity="0.6" />
        <rect x="20" y="54" width="38" height="5" rx="2.5" opacity="0.6" />
        <rect x="20" y="72" width="28" height="12" rx="6" />
        <rect x="76" y="28" width="28" height="56" rx="7" opacity="0.35" />
      </g>
      <circle
        cx="104"
        cy="28"
        r="14"
        fill="#f87171"
        stroke="#ffd057"
        strokeWidth="3"
      />
      <path d={starPath(8)} transform="translate(104 28)" fill="#0b0d24" />
    </svg>
  );
}

/** A star between the brackets of a tag. */
function GenerateArt() {
  return (
    <svg aria-hidden viewBox="0 0 130 110" className={artClass}>
      <rect x="6" y="12" width="118" height="86" rx="12" fill="#0b0d24" />
      <path
        d="M38 36 20 55 38 74M92 36 110 55 92 74"
        fill="none"
        stroke="#bfdbfe"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d={starPath(24)} transform="translate(65 55)" fill="#ffd057" />
    </svg>
  );
}
