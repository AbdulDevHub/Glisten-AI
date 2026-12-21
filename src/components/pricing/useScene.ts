import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import usePrefersReducedMotion from "@/hooks/usePrefersReducedMotion";

/**
 * Seconds before a card appears once the page has loaded: one after another
 * side by side. Stacked, only the first is in sight, so none of them wait.
 */
export function cardWait(card: HTMLElement) {
  const sideBySide = window.matchMedia("(min-width: 1024px)").matches;
  return sideBySide ? 0.2 + Number(card.dataset.card) * 0.35 : 0;
}

/**
 * Plays a picture's light once its card has appeared and is in sight, and
 * again when the mouse enters the card. The picture is complete without it.
 */
export function useScene(build: (timeline: gsap.core.Timeline) => void) {
  gsap.registerPlugin(useGSAP, ScrollTrigger);
  const scene = useRef<SVGSVGElement>(null);
  const prefersReducedMotion = usePrefersReducedMotion();

  useGSAP(
    () => {
      if (prefersReducedMotion || !scene.current) return;

      const card = scene.current.closest<HTMLElement>("[data-card]");
      if (!card) return;
      const light = gsap.timeline();
      build(light);
      // Once the card has landed: redrawing stars while it moves is choppy.
      const start = cardWait(card) + 0.8;
      const timeline = gsap
        .timeline({ scrollTrigger: { trigger: card, start: "top 80%" } })
        .add(light, start);

      const replay = () => {
        // Not before it has appeared, and not over a light still running.
        if (timeline.progress() === 1) timeline.invalidate().play(start);
      };
      card.addEventListener("mouseenter", replay);
      return () => card.removeEventListener("mouseenter", replay);
    },
    {
      scope: scene,
      dependencies: [prefersReducedMotion],
      revertOnUpdate: true,
    },
  );

  return scene;
}

/** Stars flare one after another, in the order they appear in the markup. */
export function flare(timeline: gsap.core.Timeline, spread: number, scale = 2) {
  timeline.fromTo(
    ".spark",
    { scale: 1 },
    {
      keyframes: [
        { scale, duration: 0.25, ease: "power2.out" },
        { scale: 1, duration: 0.5, ease: "power2.out" },
      ],
      transformOrigin: "50% 50%",
      stagger: { amount: spread },
    },
    0,
  );
}
