import clsx from "clsx";
import { Bricolage_Grotesque } from "next/font/google";

import { severityStyles } from "@/components/critic/styles";
import { dust, starPath } from "@/components/pricing/geometry";
import { flaws } from "@/content/home";

import Saturn from "./Saturn";

const display = Bricolage_Grotesque({ subsets: ["latin"], display: "swap" });

/** The sample page's size in pixels. The camera in Teardown.tsx scales it. */
export const PAGE = { width: 960, height: 640 };

/**
 * The pieces that lift off the page. `z` is how high, and the box is where a
 * piece's shadow and guide lines meet the page.
 */
const PIECES = {
  nav: { z: 60, x: 24, y: 20, w: 912, h: 60 },
  heading: { z: 170, x: 36, y: 112, w: 556, h: 178 },
  text: { z: 90, x: 36, y: 310, w: 456, h: 82 },
  buttons: { z: 130, x: 36, y: 412, w: 400, h: 88 },
};
type PieceName = keyof typeof PIECES;

/** None behind the words on the left. */
const STARS = dust(80, PAGE.width, 400).filter(({ x, y }) => x > 600 || y < 90);

const [PICTURE, HEADING, TEXT, BUTTONS] = [0, 1, 2, 3];

/**
 * A made-up stargazing evening's page in separate layers, with four flaws. The
 * classes in `flaws` are the ones it really uses. How far apart the layers are
 * and which flaws are fixed is set with CSS variables (see globals.css).
 */
export default function SamplePage() {
  return (
    <div
      aria-hidden
      className={clsx(display.className, "sample-page select-none")}
      style={{ width: PAGE.width, height: PAGE.height }}
    >
      <Back />
      <Sheet />
      <Piece name="nav" className="flex items-center justify-between px-6">
        <span className="flex items-center gap-2.5 text-xl font-bold">
          <Saturn className="h-9" />
          Owl Hill Nights
        </span>
        <span className="flex gap-8 text-base font-medium">
          <span>Dates</span>
          <span>The Hill</span>
          <span>Gift Cards</span>
        </span>
      </Piece>
      <Piece name="text" flaw={TEXT}>
        <Wipe
          before={
            <p className={clsx("text-xl", flaws[TEXT].before)}>
              Two hours on the hill with a guide, a big telescope and hot
              chocolate.
            </p>
          }
          after={
            <p className={clsx("text-xl", flaws[TEXT].after)}>
              Two hours on the hill with a guide, a big telescope and hot
              chocolate.
            </p>
          }
        />
      </Piece>
      <Piece name="buttons" flaw={BUTTONS}>
        <Wipe
          before={<Buttons size={flaws[BUTTONS].before} />}
          after={<Buttons size={flaws[BUTTONS].after} />}
        />
      </Piece>
      <Piece name="heading" flaw={HEADING}>
        <Wipe
          before={
            <p className={flaws[HEADING].before}>Meet Saturn This Saturday</p>
          }
          after={
            <p className={clsx("!leading-[1.04]", flaws[HEADING].after)}>
              Meet Saturn This Saturday
            </p>
          }
        />
      </Piece>
      <div
        data-flaw={PICTURE}
        className="sample-picture absolute right-12 top-32 w-[20rem]"
      >
        <Saturn className="w-full" />
        <Pin index={PICTURE} className="bottom-8 right-2" />
      </div>
    </div>
  );
}

/** The bottom layer: a night sky and the hill, with the other layers' shadows. */
function Sheet() {
  return (
    <div className="sample-sheet absolute inset-0 overflow-hidden rounded-[28px] bg-[linear-gradient(#262a86,#4b3aa8_46%,#a4589f_72%,#ff9f7d_92%)]">
      <svg viewBox="0 0 960 640" className="absolute inset-0">
        {STARS.map(({ x, y, size }, i) => (
          <path
            key={i}
            d={starPath(size * (i % 6 ? 2 : 5))}
            transform={`translate(${x} ${y})`}
            fill={i % 6 ? "#dfe1ff" : "#ffe2a0"}
            opacity={i % 6 ? 0.6 : 0.9}
          />
        ))}
        <path
          d="M0 560q130-62 270-24t250-10 220 2 220-34v146H0Z"
          fill="#5b3585"
        />
        <path d="M0 604q160-48 330-16t330-12 300-4v68H0Z" fill="#2a1f63" />
        {/* The telescope, someone looking up beside it, and their lantern. */}
        <circle cx="806" cy="560" r="46" fill="#ffc46b" opacity="0.28" />
        <g fill="#171046" stroke="#171046" strokeLinecap="round">
          <path
            d="M716 578l18-44 18 44M734 578v-44"
            fill="none"
            strokeWidth="5"
          />
          <path d="M708 546l52-34" strokeWidth="15" />
          <path d="M756 515l12-8" strokeWidth="21" />
          <circle cx="783" cy="527" r="8" />
          <path d="M774 580c0-24 0-40 9-40s10 16 10 40Z" />
        </g>
        <rect x="801" y="562" width="11" height="15" rx="3" fill="#ffd98f" />
      </svg>
      {Object.values(PIECES).map(({ x, y, w, h }) => (
        <div
          key={y}
          className="sample-shadow absolute rounded-2xl bg-[#0d0833] blur-xl"
          style={{ left: x + 14, top: y + 18, width: w, height: h }}
        />
      ))}
      <div className="sample-shadow absolute right-20 top-44 h-52 w-64 rounded-full bg-[#0d0833] blur-2xl" />
    </div>
  );
}

/** One layer: a slab that melts into the page when it's put back together. */
function Piece({
  name,
  flaw,
  className,
  children,
}: {
  name: PieceName;
  flaw?: number;
  className?: string;
  children: React.ReactNode;
}) {
  const { x, y, w, h, z } = PIECES[name];
  return (
    <>
      {[x + 16, x + w - 16].map((left) => (
        <span
          key={left}
          className="sample-guide absolute w-px"
          style={{ left, top: y + h - 8, height: z }}
        />
      ))}
      <div
        data-flaw={flaw}
        className="sample-piece absolute"
        style={
          {
            left: x,
            top: y,
            width: w,
            height: h,
            "--z": z,
          } as React.CSSProperties
        }
      >
        <span className="sample-slab absolute inset-0 rounded-2xl bg-[#1b1a60]" />
        <span className="sample-slab sample-slab-top absolute inset-0 rounded-2xl bg-[#3f3fa6] ring-1 ring-inset ring-[#a9adff]/45" />
        <div
          className={clsx(
            "sample-face absolute inset-0 text-[#fff6e6]",
            className,
          )}
        >
          {children}
        </div>
        {flaw !== undefined && (
          <Pin
            index={flaw}
            className={flaw === BUTTONS ? "-right-6 top-5" : "-right-5 -top-5"}
          />
        )}
      </div>
    </>
  );
}

/** A light sweeps from left to right and leaves the fixed version behind. */
export function Wipe({
  before,
  after,
}: {
  before: React.ReactNode;
  after: React.ReactNode;
}) {
  return (
    <>
      <div className="wipe-before absolute inset-0 p-3">{before}</div>
      <div className="wipe-after absolute inset-0 p-3">{after}</div>
      <div className="wipe-light absolute -inset-y-3 left-0 w-full">
        <span className="absolute inset-y-0 -left-px w-[3px] rounded-full bg-[#fff6d8] shadow-[0_0_18px_6px_#ffd057]" />
      </div>
    </>
  );
}

function Buttons({ size }: { size: string }) {
  return (
    <div className="flex gap-3 font-medium">
      <span className={clsx("rounded-full bg-[#ffb38a] text-[#1b1246]", size)}>
        Pick a night
      </span>
      <span className={clsx("rounded-full border border-[#e6e4ff]/70", size)}>
        See the sky map
      </span>
    </div>
  );
}

/** An issue's number, which turns into a gold star as its flaw is fixed. */
export function Pin({
  index,
  className,
}: {
  index: number;
  className?: string;
}) {
  return (
    <span
      className={clsx(
        "sample-pin absolute grid size-11 place-items-center font-sans text-xl font-semibold",
        className,
      )}
    >
      <span
        className={clsx(
          "pin-number absolute inset-0 grid place-items-center rounded-full",
          severityStyles[flaws[index].severity].pin,
        )}
      >
        {index + 1}
      </span>
      <svg
        viewBox="-16 -16 32 32"
        className="pin-star absolute -inset-2 fill-[#ffd057] stroke-[#8a5a00]"
      >
        <path d={starPath(15)} vectorEffect="non-scaling-stroke" />
      </svg>
    </span>
  );
}

function Fixed({ children }: { children: string }) {
  return <b className="font-medium text-[#ffd057]">{children}</b>;
}

/** The other side of the page: its code, with the fixes in gold. */
function Back() {
  const [picture, heading, text, buttons] = flaws.map(({ after }) => after);
  return (
    <pre className="sample-back absolute inset-0 overflow-hidden rounded-[28px] border border-blue-100/25 bg-[#0c0e20] px-10 py-8 font-mono text-[18.5px] leading-[25px] text-blue-100">
      {"export default function Nights() {\n  return (\n"}
      {'    <section className="relative rounded-3xl bg-dusk p-12">\n'}
      {"      <Nav />\n"}
      {'      <h1 className="'}
      <Fixed>{heading}</Fixed>
      {'">\n        Meet Saturn This Saturday\n      </h1>\n'}
      {'      <p className="mt-5 text-xl '}
      <Fixed>{text}</Fixed>
      {
        '">\n        Two hours on the hill with a guide, a big telescope…\n      </p>\n'
      }
      {'      <div className="mt-7 flex gap-3">\n'}
      {'        <a className="rounded-full bg-[#ffb38a] '}
      <Fixed>{buttons}</Fixed>
      {'">\n          Pick a night\n        </a>\n'}
      {'        <a className="rounded-full border '}
      <Fixed>{buttons}</Fixed>
      {'">\n          See the sky map\n        </a>\n      </div>\n'}
      {'      <Saturn className="absolute top-32 '}
      <Fixed>{picture}</Fixed>
      {'" />\n    </section>\n  );\n}'}
    </pre>
  );
}
