import clsx from "clsx";
import Image from "next/image";
import type { ReactNode } from "react";

import { Versions, Widths } from "@/components/features/DetailCards";
import { starPath } from "@/components/pricing/geometry";
import { images } from "@/content/images";
import type { StepPictureId } from "@/content/use-cases";

const EASE =
  "transition duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none";
const SCREEN =
  "absolute max-w-none rounded-xl border border-slate-100/20 shadow-[0_20px_60px_rgba(0,0,0,0.6)]";

const PICTURES: Record<StepPictureId, ReactNode> = {
  widths: <Widths />,
  versions: <Versions />,
  critique: <Shot image={images.hero} place="left-[5%] top-[7%] w-[118%]" />,
  fix: (
    <Shot
      image={images.bentoFix}
      place="left-[6%] top-1/2 w-[185%] -translate-y-1/2"
    />
  ),
  // Only the design with its pins, which fills the picture.
  pins: (
    <Image
      src={images.heroMobile.src}
      alt=""
      width={images.heroMobile.width}
      height={images.heroMobile.height}
      sizes="(min-width: 1024px) 660px, 110vw"
      className="w-[111.2%] max-w-none -translate-x-[5.1%] -translate-y-[3.1%]"
    />
  ),
  preview: (
    <Shot image={images.bentoGenerate} place="left-[6%] top-[9%] w-[110%]" />
  ),
  // The critique's card about one issue, cut out of the whole screenshot.
  issue: (
    <div className="absolute inset-x-[6%] -bottom-4 top-[9%] overflow-hidden rounded-xl">
      <Image
        src={images.hero.src}
        alt=""
        width={images.hero.width}
        height={images.hero.height}
        sizes="(min-width: 1024px) 1500px, 230vw"
        className="w-[252%] max-w-none -translate-x-[59.6%] -translate-y-[37.1%]"
      />
    </div>
  ),
  score: <Score />,
  clients: <Clients />,
  upload: <Upload />,
};

/** What a step looks like: a real screenshot where there is one. */
export default function StepPicture({ picture }: { picture: StepPictureId }) {
  return (
    <div
      aria-hidden
      className="relative aspect-[16/10] overflow-hidden rounded-3xl border border-slate-100/15 bg-[#0c0e20] bg-[radial-gradient(80%_100%_at_50%_30%,rgba(59,130,246,0.3),transparent)]"
    >
      {PICTURES[picture]}
    </div>
  );
}

function Shot({
  image,
  place,
}: {
  image: { src: string; width: number; height: number };
  place: string;
}) {
  return (
    <Image
      src={image.src}
      alt=""
      width={image.width}
      height={image.height}
      sizes="(min-width: 1024px) 1100px, 185vw"
      className={clsx(SCREEN, place)}
    />
  );
}

const SCORES = [
  [70, 190],
  [170, 158],
  [270, 116],
  [370, 62],
];

/** Each version a little higher than the last. */
function Score() {
  const line = `M${SCORES.map((point) => point.join(" ")).join("L")}`;
  return (
    <svg viewBox="0 0 440 275" className="size-full">
      {SCORES.map(([x, y], i) => (
        <g key={x}>
          <path
            d={`M${x} ${y + 22}V228`}
            strokeDasharray="3 6"
            className="stroke-blue-200/30"
          />
          <text
            x={x}
            y="252"
            textAnchor="middle"
            fontSize="14"
            className="fill-slate-300"
          >
            Version {i + 1}
          </text>
        </g>
      ))}
      <path
        d={line}
        fill="none"
        strokeWidth="1.5"
        className="stroke-blue-200/50"
      />
      <path
        d={line}
        fill="none"
        pathLength={1}
        strokeWidth="2.5"
        strokeLinecap="round"
        className="cover-beam stroke-yellow-200"
      />
      {SCORES.map(([x, y], i) => (
        <path
          key={x}
          d={starPath(11 + i * 5)}
          transform={`translate(${x} ${y})`}
          className={
            i === SCORES.length - 1 ? "fill-[#ffd057]" : "fill-blue-100"
          }
        />
      ))}
    </svg>
  );
}

/** One folder per client, with each page a star inside. */
function Clients() {
  return (
    <svg viewBox="0 0 440 275" className="size-full">
      {[
        { x: 34, name: "Client A", pages: 3 },
        { x: 164, name: "Client B", pages: 5 },
        { x: 294, name: "Client C", pages: 2 },
      ].map(({ x, name, pages }, folder) => (
        <g key={name} transform={`translate(${x} 74)`}>
          <path
            d="M0 12Q0 0 12 0H38L50 14H100Q112 14 112 26V108Q112 120 100 120H12Q0 120 0 108Z"
            strokeWidth="1.5"
            className={clsx(
              EASE,
              folder === 1
                ? "fill-[#2a2410] stroke-[#ffd057]"
                : "fill-[#161a38] stroke-blue-200/40",
            )}
          />
          {Array.from({ length: pages }, (_, i) => (
            <path
              key={i}
              d={starPath(11)}
              transform={`translate(${26 + (i % 3) * 30} ${48 + Math.floor(i / 3) * 34})`}
              className={folder === 1 ? "fill-[#ffd057]" : "fill-blue-100"}
            />
          ))}
          <text
            x="56"
            y="148"
            textAnchor="middle"
            fontSize="15"
            className="fill-slate-300"
          >
            {name}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** A design frame, with its selection handles, on its way up. */
function Upload() {
  const corners = [
    [120, 78],
    [320, 78],
    [120, 218],
    [320, 218],
  ];
  return (
    <svg viewBox="0 0 440 275" className="size-full">
      <text x="120" y="62" fontSize="14" className="fill-slate-300">
        Frame 1
      </text>
      <rect
        x="120"
        y="78"
        width="200"
        height="140"
        strokeWidth="1.5"
        className="fill-[#161a38] stroke-blue-300"
      />
      <g className="fill-blue-100">
        <rect x="140" y="100" width="84" height="13" rx="4" />
        <rect x="140" y="121" width="62" height="13" rx="4" />
      </g>
      <rect x="140" y="178" width="52" height="20" rx="10" fill="#ffd057" />
      <rect
        x="240"
        y="98"
        width="60"
        height="100"
        rx="6"
        className="fill-blue-400/40"
      />
      {corners.map(([x, y]) => (
        <path
          key={`${x},${y}`}
          d={starPath(10)}
          transform={`translate(${x} ${y})`}
          className="fill-blue-100"
        />
      ))}
      <g transform="translate(320 218)">
        <circle r="30" fill="#ffd057" />
        <path
          d="M0 13V-12M-11 -2L0 -13L11 -2"
          fill="none"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="stroke-[#070815]"
        />
      </g>
    </svg>
  );
}
