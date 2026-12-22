import clsx from "clsx";
import type { ReactNode } from "react";

import { Wipe } from "@/components/home/SamplePage";
import { starPath } from "@/components/pricing/geometry";
import { checks, type CheckId } from "@/content/features";

const roast = (name: string, taste: string) => (
  <span className="rounded-xl bg-[#f1e3cb] px-3 py-2.5">
    <b className="block text-lg leading-tight">{name}</b>
    <span className="text-sm">{taste}</span>
  </span>
);

const button = (label: string, className: string) => (
  <span className={clsx("rounded-full px-5 py-3 font-medium", className)}>
    {label}
  </span>
);

const RUST = "bg-[#b04a22] text-white";

/** A piece of the coffee shop's page (`FixDemo.tsx`), before and after. */
const PIECES: Record<CheckId, { before: ReactNode; after: ReactNode }> = {
  spacing: {
    before: (
      <div className="flex">
        {roast("Dawn", "Bright")}
        <span className="w-1" />
        {roast("Noon", "Nutty")}
        <span className="w-9" />
        {roast("Dusk", "Dark")}
      </div>
    ),
    after: (
      <div className="flex gap-3">
        {roast("Dawn", "Bright")}
        {roast("Noon", "Nutty")}
        {roast("Dusk", "Dark")}
      </div>
    ),
  },
  alignment: {
    before: (
      <div>
        <b className="ml-3 block text-2xl">How We Roast</b>
        <span className="mt-1 block">Small batches, every Tuesday</span>
        <span className="ml-5 mt-1 block">Packed the same afternoon</span>
      </div>
    ),
    after: (
      <div>
        <b className="block text-2xl">How We Roast</b>
        <span className="mt-1 block">Small batches, every Tuesday</span>
        <span className="mt-1 block">Packed the same afternoon</span>
      </div>
    ),
  },
  contrast: {
    before: (
      <p className="max-w-[16rem] text-xl text-[#e3d5bf]">
        Whole beans in a paper bag you can put in the compost.
      </p>
    ),
    after: (
      <p className="max-w-[16rem] text-xl text-[#5c4632]">
        Whole beans in a paper bag you can put in the compost.
      </p>
    ),
  },
  typography: {
    before: (
      <p className="font-medium leading-tight">
        <span className="text-3xl font-light">Coffee </span>
        <span className="text-lg font-bold">with a </span>
        <span className="text-4xl">story</span>
        <span className="block text-xs">Grind it fresh </span>
        <span className="text-2xl font-bold">each morning.</span>
      </p>
    ),
    after: (
      <p>
        <span className="block text-3xl font-bold leading-tight">
          Coffee with a story
        </span>
        <span className="mt-1 block text-lg">Grind it fresh each morning.</span>
      </p>
    ),
  },
  hierarchy: {
    before: (
      <div className="flex gap-3">
        {button("Buy a bag", RUST)}
        {button("See all roasts", RUST)}
      </div>
    ),
    after: (
      <div className="flex gap-3">
        {button("Buy a bag", RUST)}
        {button("See all roasts", "ring-1 ring-inset ring-[#7a3416]/60")}
      </div>
    ),
  },
  accessibility: {
    before: (
      <div className="grid gap-3 text-lg">
        <span className="flex items-center gap-2.5">
          <span className="size-3 rounded-full bg-[#2f8f5b]" />
          House roast
        </span>
        <span className="flex items-center gap-2.5">
          <span className="size-3 rounded-full bg-[#c8402a]" />
          Decaf
        </span>
      </div>
    ),
    after: (
      <div className="grid gap-3 text-lg">
        <span className="flex items-center gap-2.5">
          <span className="size-3 rounded-full bg-[#2f8f5b]" />
          House roast: in stock
        </span>
        <span className="flex items-center gap-2.5">
          <span className="size-3 rounded-full bg-[#c8402a]" />
          Decaf: sold out
        </span>
      </div>
    ),
  },
};

/** The six things the critic checks, each shown on a piece of a real page. */
export default function CheckGrid() {
  return (
    <ul className="mt-12 grid w-full gap-x-6 gap-y-10 sm:grid-cols-2 md:mt-16 lg:grid-cols-3 lg:gap-x-8 lg:gap-y-14">
      {checks.map(({ id, title, body }) => (
        <li key={id} className="check-slab group">
          <div
            aria-hidden
            className="relative h-44 rounded-3xl bg-[#fffaf0] text-[#3b2a1c] shadow-[0_10px_0_-1px_#dcc6a2,0_34px_50px_-22px_rgba(29,58,82,0.55)] transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none [@media(hover:hover)]:group-hover:-translate-y-1.5"
          >
            <Wipe
              before={<Middle>{PIECES[id].before}</Middle>}
              after={<Middle>{PIECES[id].after}</Middle>}
            />
            <span className="absolute -right-3 -top-3 grid size-10 place-items-center">
              <span className="pin-number absolute inset-1 rounded-full bg-red-400 ring-4 ring-red-400/30" />
              <svg
                viewBox="-16 -16 32 32"
                className="pin-star absolute -inset-1.5 fill-[#ffd057] stroke-[#8a5a00]"
              >
                <path d={starPath(15)} vectorEffect="non-scaling-stroke" />
              </svg>
            </span>
          </div>
          <h3 className="mt-7 text-2xl font-bold text-[#102a40]">{title}</h3>
          <p className="mt-1.5 max-w-sm text-pretty text-lg text-[#27465c]">
            {body}
          </p>
        </li>
      ))}
    </ul>
  );
}

function Middle({ children }: { children: ReactNode }) {
  return <div className="flex h-full items-center px-4">{children}</div>;
}
