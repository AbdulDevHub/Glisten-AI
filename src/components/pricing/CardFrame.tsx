"use client";

import { useRef } from "react";
import clsx from "clsx";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

import usePrefersReducedMotion from "@/hooks/usePrefersReducedMotion";
import type { Plan } from "@/content/pricing";

import { starPath } from "./geometry";
import { cardWait } from "./useScene";

/** Each frame's metal, brightest at two opposite corners, and its glow. */
const FRAMES: Record<Plan["id"], { light: string; glow: string; gem: string }> =
  {
    byok: {
      light:
        "bg-[conic-gradient(from_-20deg,#fff,#93c5fd_8%,#33415c_22%,#1e293b_36%,#93c5fd_46%,#fff_50%,#93c5fd_58%,#33415c_72%,#1e293b_86%,#93c5fd_96%,#fff)]",
      glow: "shadow-[0_0_36px_-4px_rgba(147,197,253,0.4),0_40px_90px_-30px_rgba(147,197,253,0.45)]",
      gem: "fill-blue-50 drop-shadow-[0_0_10px_rgba(191,219,254,0.9)]",
    },
    pro: {
      light:
        "bg-[conic-gradient(from_-20deg,#fff,#ffd057_9%,#b7791f_22%,#5c3a0c_36%,#ffd057_45%,#fff_50%,#ffd057_59%,#b7791f_72%,#5c3a0c_86%,#ffd057_95%,#fff)]",
      glow: "shadow-[0_0_48px_-6px_rgba(255,208,87,0.5),0_40px_90px_-30px_rgba(255,208,87,0.5)]",
      gem: "fill-[#fff6d8] drop-shadow-[0_0_14px_rgba(255,208,87,1)]",
    },
    team: {
      light:
        "bg-[conic-gradient(from_-20deg,#fff,#60a5fa_8%,#1d4ed8_22%,#172554_36%,#60a5fa_46%,#fff_50%,#60a5fa_58%,#1d4ed8_72%,#172554_86%,#60a5fa_96%,#fff)]",
      glow: "shadow-[0_0_36px_-4px_rgba(59,130,246,0.6),0_40px_90px_-30px_rgba(59,130,246,0.65)]",
      gem: "fill-blue-100 drop-shadow-[0_0_10px_rgba(96,165,250,1)]",
    },
  };

type CardFrameProps = {
  planId: Plan["id"];
  /** The card's place in the row, from 0. */
  index: number;
  featured?: boolean;
  children: React.ReactNode;
};

/**
 * A thick metal frame with a light that travels around it. The card rises
 * into place after the page loads, and the light runs one lap.
 */
export default function CardFrame({
  planId,
  index,
  featured,
  children,
}: CardFrameProps) {
  gsap.registerPlugin(useGSAP);
  const card = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = usePrefersReducedMotion();
  const frame = FRAMES[planId];

  useGSAP(
    () => {
      if (prefersReducedMotion || !card.current) return;
      const wait = cardWait(card.current);
      gsap
        .timeline()
        .fromTo(
          ".card-body",
          { y: 120, scale: 0.9, opacity: 0 },
          {
            y: 0,
            scale: 1,
            opacity: 1,
            duration: 1,
            ease: "expo.out",
            clearProps: "transform",
          },
          wait,
        )
        .fromTo(
          ".frame-lap",
          { rotation: -360 },
          { rotation: 0, duration: 2, ease: "power3.out" },
          wait,
        )
        .fromTo(
          ".frame-gem",
          { scale: 0, rotation: -90 },
          {
            scale: 1,
            rotation: 0,
            duration: 0.6,
            ease: "expo.out",
            stagger: 0.15,
          },
          wait + 0.5,
        );
    },
    { scope: card, dependencies: [prefersReducedMotion], revertOnUpdate: true },
  );

  return (
    <div
      ref={card}
      data-card={index}
      className={clsx("group", !featured && "relative z-10 lg:my-8")}
    >
      <div className="card-body relative h-full will-change-transform focus-within:!opacity-100 [@media(prefers-reduced-motion:no-preference)_and_(scripting:enabled)]:opacity-0">
        <div
          className={clsx(
            "relative h-full overflow-hidden",
            featured ? "rounded-[1.75rem] p-1" : "rounded-3xl p-[3px]",
            frame.glow,
          )}
        >
          {/* Bigger than the card's diagonal, so it covers it at any angle. */}
          <div
            aria-hidden
            className="frame-lap absolute -left-[150%] top-1/2 -mt-[200%] aspect-square w-[400%] will-change-transform"
          >
            <div
              className={clsx(
                "size-full animate-[spin_9s_linear_infinite] motion-reduce:animate-none",
                frame.light,
                !featured &&
                  "[animation-play-state:paused] group-hover:[animation-play-state:running]",
              )}
            />
          </div>
          <section
            aria-labelledby={`plan-${planId}`}
            className={clsx(
              "relative flex h-full flex-col overflow-hidden",
              featured
                ? "rounded-3xl bg-[#12142e]"
                : "rounded-[1.3125rem] bg-[#0c0e20]",
            )}
          >
            {children}
          </section>
        </div>
        {["left-0 top-0", "bottom-0 right-0"].map((corner) => (
          <svg
            key={corner}
            viewBox="-10 -10 20 20"
            aria-hidden
            className={clsx(
              "frame-gem pointer-events-none absolute overflow-visible will-change-transform",
              featured ? "-m-3.5 size-10" : "-m-2.5 size-8",
              corner,
              frame.gem,
            )}
          >
            <path d={starPath(10)} />
          </svg>
        ))}
      </div>
    </div>
  );
}
