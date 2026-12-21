"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import usePrefersReducedMotion from "@/hooks/usePrefersReducedMotion";

const GRID = [14, 30] as const;
const WIDTH = 935;
const HEIGHT = 425;
const SPACING = 32;
/** One small star, starting at 0,0, and the middle it turns around. */
const STAR =
  "M0,0a0.14,0.14,0,0,1,0.26,0l0.14,0.36a2.132,2.132,0,0,0,1.27,1.27l0.37,0.14a0.14,0.14,0,0,1,0,0.26l-0.37,0.14a2.132,2.132,0,0,0,-1.27,1.27l-0.14,0.37a0.14,0.14,0,0,1,-0.26,0l-0.14,-0.37a2.132,2.132,0,0,0,-1.27,-1.27l-0.36,-0.14a0.14,0.14,0,0,1,0,-0.26l0.37,-0.14a2.132,2.132,0,0,0,1.26,-1.27l0.14,-0.36z";
const STAR_CENTER = { x: 0.13, y: 1.9 };

/** Room around a star in its stamp, in star units. */
const STAMP = 6;
/** Steps from white to gold; more than the eye can tell apart. */
const SHADES = 16;

/** One star per shade, drawn once, so each frame only has to place them. */
function makeStamps(pixelsPerUnit: number) {
  const shape = new Path2D(STAR);
  const shade = gsap.utils.interpolate("#fff", "#ffd057");
  const size = Math.max(1, Math.ceil(STAMP * pixelsPerUnit));
  return Array.from({ length: SHADES }, (_, i) => {
    const stamp = document.createElement("canvas");
    stamp.width = stamp.height = size;
    const context = stamp.getContext("2d");
    if (context) {
      context.scale(size / STAMP, size / STAMP);
      context.translate(STAMP / 2 - STAR_CENTER.x, STAMP / 2 - STAR_CENTER.y);
      context.fillStyle = shade(i / (SHADES - 1));
      context.fill(shape);
    }
    return stamp;
  });
}

/**
 * A field of twinkling stars. GSAP animates plain objects and a canvas draws
 * them, which is far lighter than animating 420 SVG elements.
 */
export default function StarGrid() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const prefersReducedMotion = usePrefersReducedMotion();
  gsap.registerPlugin(useGSAP);

  useGSAP(
    () => {
      const canvas = canvasRef.current;
      const context = canvas?.getContext("2d");
      if (!canvas || !context) return;

      const stars = Array.from({ length: GRID[0] * GRID[1] }, (_, i) => ({
        x: (i % GRID[1]) * SPACING + STAR_CENTER.x,
        y: Math.floor(i / GRID[1]) * SPACING + 10 + STAR_CENTER.y,
        opacity: prefersReducedMotion ? 0.2 : 0,
        rotate: 0,
        scale: 1,
        /** 0 is white, 1 is gold. */
        gold: 0,
      }));
      let small: HTMLCanvasElement[] = [];
      let large: HTMLCanvasElement[] = [];

      const draw = () => {
        if (!small.length) return;
        const unit = canvas.width / WIDTH;
        context.setTransform(1, 0, 0, 1, 0, 0);
        context.clearRect(0, 0, canvas.width, canvas.height);
        for (const star of stars) {
          if (star.opacity <= 0) continue;
          const angle = (star.rotate * Math.PI) / 180;
          const cos = Math.cos(angle) * star.scale * unit;
          const sin = Math.sin(angle) * star.scale * unit;
          context.setTransform(
            cos,
            sin,
            -sin,
            cos,
            star.x * unit,
            star.y * unit,
          );
          context.globalAlpha = star.opacity;
          const stamps = star.scale > 1.5 ? large : small;
          context.drawImage(
            stamps[Math.round(star.gold * (SHADES - 1))],
            -STAMP / 2,
            -STAMP / 2,
            STAMP,
            STAMP,
          );
        }
      };

      const resize = new ResizeObserver(() => {
        const density = Math.min(window.devicePixelRatio, 2);
        canvas.width = Math.round(canvas.clientWidth * density);
        canvas.height = Math.round(canvas.clientHeight * density);
        small = makeStamps(canvas.width / WIDTH);
        large = makeStamps((canvas.width / WIDTH) * 3);
        draw();
      });
      resize.observe(canvas);
      if (prefersReducedMotion) return () => resize.disconnect();

      const twinkle = [
        {
          opacity: 0.4,
          rotate: "+=180",
          gold: 1,
          scale: 3,
          duration: 0.6,
          stagger: { amount: 2, grid: GRID, from: "center" as const },
        },
        {
          opacity: 0.2,
          rotate: "+=180",
          gold: 0,
          scale: 1,
          delay: -2,
          duration: 0.6,
          stagger: { amount: 3, grid: GRID, from: "center" as const },
        },
      ];
      const timeline = gsap
        .timeline({ onUpdate: draw })
        // Entrance, then a wave every few seconds.
        .to(stars, { keyframes: [{ opacity: 0, duration: 0 }, ...twinkle] })
        .to(stars, {
          delay: 2,
          repeat: -1,
          repeatDelay: 2,
          keyframes: twinkle,
        });

      // Rests while it's scrolled out of sight.
      const watch = new IntersectionObserver(([entry]) =>
        timeline.paused(!entry.isIntersecting),
      );
      watch.observe(canvas);

      return () => {
        resize.disconnect();
        watch.disconnect();
      };
    },
    { dependencies: [prefersReducedMotion], revertOnUpdate: true },
  );

  return (
    <canvas
      ref={canvasRef}
      id="star-grid"
      aria-hidden
      className="absolute -top-14 -z-10 w-full"
      style={{
        aspectRatio: `${WIDTH} / ${HEIGHT}`,
        maskImage: "linear-gradient(black, transparent)",
      }}
    />
  );
}
