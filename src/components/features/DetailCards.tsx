import clsx from "clsx";

import PictureCard from "@/components/PictureCard";
import KeyScene from "@/components/pricing/KeyScene";
import { starPath } from "@/components/pricing/geometry";

const EASE =
  "transition duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none";

/** What else comes with both tools. */
export default function DetailCards() {
  return (
    <div className="mt-14 grid w-full gap-5 lg:grid-cols-12">
      <PictureCard
        as="h3"
        href="/docs/generator"
        title="Every Version Kept"
        description="Each change is a new version. Go back to any of them and carry on from there."
        span="lg:col-span-7"
        picture={<Versions />}
      />
      <PictureCard
        as="h3"
        href="/docs/critic"
        title="Desktop and Phone"
        description="Give the critic a public URL and it captures the page at both widths."
        span="lg:col-span-5"
        picture={<Widths />}
      />
      <PictureCard
        as="h3"
        href="/docs/byok"
        title="Your Own Key"
        description="Use your Claude, OpenAI or Gemini key on the free plan and pay your provider directly."
        span="lg:col-span-5"
        picture={
          <div className="mx-auto h-full max-w-md px-6 py-4">
            <KeyScene provider="openai" />
          </div>
        }
      />
      <PictureCard
        as="h3"
        href="/privacy"
        title="Private by Default"
        description="Only you or your team can see your uploads and projects. API keys are encrypted."
        span="lg:col-span-7"
        picture={<Private />}
      />
    </div>
  );
}

/** Version 5 went back to version 2, so the path splits there. */
const TREE = [
  [50, 100],
  [150, 100],
  [250, 58],
  [350, 58],
  [250, 150],
  [350, 150],
  [450, 150],
];
const LATEST = TREE.length - 1;
const DROPPED = "M150 100L250 58H350";
const KEPT = "M50 100H150L250 150H450";

export function Versions() {
  return (
    <svg viewBox="0 0 500 210" className="size-full px-4">
      <g fill="none" strokeWidth="2">
        <path d={DROPPED} className="stroke-blue-200/30" />
        <path d={KEPT} className="stroke-[#ffd057]/60" />
        <path
          d={KEPT}
          pathLength={1}
          strokeWidth="3"
          strokeLinecap="round"
          className="cover-beam stroke-yellow-100"
        />
      </g>
      {TREE.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <path
            d={starPath(i === LATEST ? 24 : 15)}
            className={clsx(
              EASE,
              "group-hover:rotate-90",
              i === 2 || i === 3 ? "fill-blue-200/60" : "fill-[#ffd057]",
            )}
          />
          <text
            y={i === LATEST ? -32 : -24}
            textAnchor="middle"
            fontSize="16"
            className="fill-slate-300"
          >
            {i + 1}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** One page at both capture widths. */
export function Widths() {
  return (
    <svg viewBox="0 0 400 280" className="size-full p-4">
      <g className={clsx(EASE, "group-hover:-translate-x-2")}>
        <rect
          x="20"
          y="36"
          width="300"
          height="190"
          rx="10"
          className="fill-[#161a38] stroke-blue-200/40"
        />
        <rect x="40" y="56" width="50" height="8" rx="4" fill="#ffd057" />
        <path
          d="M236 60h14M260 60h14M284 60h14"
          strokeWidth="4"
          strokeLinecap="round"
          className="stroke-blue-200/50"
        />
        <g className="fill-blue-100">
          <rect x="40" y="92" width="120" height="14" rx="4" />
          <rect x="40" y="114" width="90" height="14" rx="4" />
        </g>
        <rect x="40" y="144" width="54" height="20" rx="10" fill="#ffd057" />
        <rect
          x="180"
          y="86"
          width="120"
          height="116"
          rx="8"
          className="fill-blue-400/40"
        />
        <text x="20" y="250" fontSize="15" className="fill-slate-300">
          1440 px
        </text>
      </g>
      <g className={clsx(EASE, "group-hover:-translate-y-2")}>
        <rect
          x="292"
          y="76"
          width="82"
          height="168"
          rx="10"
          strokeWidth="1.5"
          className="fill-[#0c0e20] stroke-[#ffd057]"
        />
        <rect x="302" y="88" width="24" height="6" rx="3" fill="#ffd057" />
        <rect
          x="302"
          y="106"
          width="62"
          height="50"
          rx="6"
          className="fill-blue-400/40"
        />
        <g className="fill-blue-100">
          <rect x="302" y="168" width="58" height="9" rx="3" />
          <rect x="302" y="183" width="42" height="9" rx="3" />
        </g>
        <rect x="302" y="206" width="62" height="20" rx="10" fill="#ffd057" />
        <text x="292" y="266" fontSize="15" className="fill-slate-300">
          390 px
        </text>
      </g>
    </svg>
  );
}

const SHIELD = [
  [250, 22],
  [330, 52],
  [324, 128],
  [296, 170],
  [250, 198],
  [204, 170],
  [176, 128],
  [170, 52],
];
const SHIELD_LINE = `M${SHIELD.map((point) => point.join(" ")).join("L")}Z`;

/** A shield of stars around one project. */
function Private() {
  return (
    <svg viewBox="0 0 500 220" className="size-full p-3">
      <path
        d={SHIELD_LINE}
        strokeWidth="1.5"
        className="fill-blue-500/20 stroke-blue-200/50"
      />
      <path
        d={SHIELD_LINE}
        fill="none"
        pathLength={1}
        strokeWidth="2.5"
        strokeLinecap="round"
        className="cover-beam stroke-yellow-200"
      />
      {SHIELD.map(([x, y]) => (
        <path
          key={`${x},${y}`}
          d={starPath(9)}
          transform={`translate(${x} ${y})`}
          className="fill-blue-100"
        />
      ))}
      <g transform="translate(250 106)">
        <path
          d={starPath(38)}
          className={clsx(EASE, "fill-[#ffd057] group-hover:rotate-90")}
        />
      </g>
    </svg>
  );
}
