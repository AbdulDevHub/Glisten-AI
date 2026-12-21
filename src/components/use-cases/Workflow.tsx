"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { starPath } from "@/components/pricing/geometry";
import type { UseCase } from "@/content/use-cases";
import usePrefersReducedMotion from "@/hooks/usePrefersReducedMotion";

import StepPicture from "./StepPicture";

/** How far down the screen the light has come: stars above it are lit. */
const LIGHT = "62%";

/**
 * The steps along a trail. The trail fills with light as you scroll, and each
 * star wakes up when the light gets there. Without motion all of it is lit.
 */
export default function Workflow({ steps }: { steps: UseCase["steps"] }) {
  gsap.registerPlugin(useGSAP, ScrollTrigger);
  const trail = useRef<HTMLOListElement>(null);
  const prefersReducedMotion = usePrefersReducedMotion();

  useGSAP(
    () => {
      if (prefersReducedMotion) return;
      const items = gsap.utils.toArray<HTMLElement>("li", trail.current);
      items.forEach((item) => {
        const line = item.querySelector("[data-line]");
        gsap.fromTo(
          item.querySelector("[data-light]"),
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: "none",
            scrollTrigger: {
              trigger: line,
              start: `top ${LIGHT}`,
              end: `bottom ${LIGHT}`,
              scrub: true,
            },
          },
        );
        item.dataset.lit = "false";
        ScrollTrigger.create({
          trigger: item.querySelector("[data-star]"),
          start: `center ${LIGHT}`,
          onEnter: () => (item.dataset.lit = "true"),
          onLeaveBack: () => (item.dataset.lit = "false"),
        });
      });
      return () => items.forEach((item) => (item.dataset.lit = "true"));
    },
    {
      scope: trail,
      dependencies: [prefersReducedMotion],
      revertOnUpdate: true,
    },
  );

  return (
    <ol ref={trail} className="mt-12 lg:mt-16">
      {steps.map(({ title, body, picture }) => (
        <li
          key={title}
          data-lit="true"
          className="group/step relative grid items-center gap-6 pb-14 pl-12 last:pb-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] lg:gap-32 lg:py-6 lg:pl-0 lg:last:pb-6"
        >
          {/* Beside the steps on phones, between the columns on large screens. */}
          <span
            aria-hidden
            data-line
            className="absolute bottom-0 left-3.5 top-0 w-0.5 -translate-x-1/2 bg-blue-200/20 group-first/step:top-3.5 group-last/step:bottom-auto group-last/step:h-3.5 lg:left-[calc((100%-8rem)/2.35+4rem)] lg:group-first/step:top-1/2 lg:group-last/step:h-1/2"
          >
            <span
              data-light
              className="absolute inset-0 origin-top bg-[#ffd057]"
            />
          </span>
          <span
            aria-hidden
            data-star
            className="absolute left-0 top-0 grid size-7 place-items-center lg:left-[calc((100%-8rem)/2.35+4rem)] lg:top-1/2 lg:-ml-6 lg:-mt-6 lg:size-12"
          >
            <span className="absolute -inset-4 scale-50 rounded-full bg-[radial-gradient(closest-side,rgba(255,208,87,0.45),transparent)] opacity-0 transition duration-700 group-data-[lit=true]/step:scale-100 group-data-[lit=true]/step:opacity-100 motion-reduce:transition-none" />
            <svg
              viewBox="-16 -16 32 32"
              className="relative size-full -rotate-90 scale-[0.6] fill-[#64749c] transition duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] group-data-[lit=true]/step:rotate-0 group-data-[lit=true]/step:scale-100 group-data-[lit=true]/step:fill-[#ffd057] motion-reduce:transition-none"
            >
              <path d={starPath(16)} />
            </svg>
          </span>
          <div>
            <h3 className="text-2xl font-medium transition-colors duration-500 group-data-[lit=false]/step:text-slate-400 md:text-4xl">
              {title}
            </h3>
            <p className="mt-3 text-pretty text-lg text-slate-300">{body}</p>
          </div>
          <StepPicture picture={picture} />
        </li>
      ))}
    </ol>
  );
}
