"use client";

import { useRef } from "react";
import clsx from "clsx";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

import { dust, starPath, type Point } from "@/components/pricing/geometry";
import type { ContactTopic } from "@/content/contact";
import usePrefersReducedMotion from "@/hooks/usePrefersReducedMotion";

/**
 * A paper plane made of stars, in the order they light up: four for the name,
 * four for the email, and the rest, up to the tip, for the message.
 */
const STARS: Point[] = [
  { x: 138, y: 250 },
  { x: 160, y: 182 },
  { x: 60, y: 140 },
  { x: 108, y: 161 },
  { x: 182, y: 232 },
  { x: 205, y: 282 },
  { x: 150, y: 110 },
  { x: 252, y: 203 },
  { x: 222, y: 137 },
  { x: 245, y: 78 },
  { x: 298, y: 124 },
  { x: 283, y: 91 },
  { x: 345, y: 45 },
];
const LINES = [
  [2, 3],
  [3, 1],
  [2, 6],
  [6, 9],
  [9, 12],
  [1, 8],
  [8, 11],
  [11, 12],
  [1, 4],
  [4, 5],
  [5, 7],
  [7, 10],
  [10, 12],
  [1, 0],
  [0, 4],
];
const TIP = STARS.length - 1;
const DUST = dust(46, 400, 320);

/** The point the plane turns around, and where its nose points at rest. */
const MIDDLE = "205 165";
const HEADING = -38;
/** Sparks come out of the tail in turn, so fast typing leaves a stream. */
const SPARKS = 14;

export const STAR_COUNT = STARS.length;

type PaperPlaneProps = {
  /** How many stars are lit. */
  lit: number;
  sent: boolean;
  topic: ContactTopic;
  /** The field being filled in, which the plane points at. */
  target: HTMLElement | null;
  /** Goes up with every keystroke. */
  strokes: number;
  /** Goes up when something is wrong. */
  bumps: number;
  className?: string;
};

/**
 * Hovers beside the form and joins in: it points at the field you're in,
 * jumps and sheds sparks as you type, and has a trick for each topic. Once
 * the message is sent, it flies off and leaves a star.
 */
export default function PaperPlane({
  lit,
  sent,
  topic,
  target,
  strokes,
  bumps,
  className,
}: PaperPlaneProps) {
  gsap.registerPlugin(useGSAP);
  const svg = useRef<SVGSVGElement>(null);
  const lastTopic = useRef(topic);
  const still = usePrefersReducedMotion();

  const shake = () =>
    gsap.fromTo(
      "[data-trick]",
      { rotation: -9, svgOrigin: MIDDLE },
      {
        rotation: 9,
        duration: 0.07,
        repeat: 7,
        yoyo: true,
        ease: "sine.inOut",
        onComplete: () => void gsap.set("[data-trick]", { rotation: 0 }),
      },
    );

  const spark = (index: number, delay = 0) => {
    const spread = ((index * 0.618) % 1) - 0.5;
    gsap.fromTo(
      `[data-spark="${index % SPARKS}"]`,
      { x: 0, y: spread * 60, scale: 1, opacity: 1, rotation: 0 },
      {
        x: -70 - Math.abs(spread) * 60,
        y: 70 + spread * 130,
        scale: 0.2,
        opacity: 0,
        rotation: 180,
        duration: 1.1,
        delay,
        immediateRender: delay === 0,
        ease: "power2.out",
        overwrite: true,
      },
    );
  };

  // Hovering.
  useGSAP(
    () => {
      if (still) return;
      gsap.to("[data-float]", {
        y: 9,
        rotation: 2,
        svgOrigin: MIDDLE,
        duration: 2.4,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
    },
    { scope: svg, dependencies: [still], revertOnUpdate: true },
  );

  // Pointing at the field.
  useGSAP(
    () => {
      if (still || !svg.current) return;
      let turn = 0;
      if (target) {
        const from = svg.current.getBoundingClientRect();
        const to = target.getBoundingClientRect();
        const angle = Math.atan2(
          to.top + to.height / 2 - (from.top + from.height / 2),
          to.left + to.width / 2 - (from.left + from.width / 2),
        );
        turn = gsap.utils.clamp(-15, 60, (angle * 180) / Math.PI - HEADING);
      }
      const motion = { duration: 0.9, ease: "back.out(1.6)", overwrite: true };
      gsap.to("[data-aim]", { rotation: turn, svgOrigin: MIDDLE, ...motion });
      // The stars themselves stay upright.
      gsap.to("[data-star]", {
        rotation: -turn,
        transformOrigin: "50% 50%",
        ...motion,
      });
    },
    { scope: svg, dependencies: [target, still] },
  );

  // A little jump for each keystroke.
  useGSAP(
    () => {
      if (still || strokes === 0) return;
      gsap
        .timeline({ defaults: { overwrite: true } })
        .to("[data-jump]", { x: 9, y: -7, duration: 0.07, ease: "power2.out" })
        .to("[data-jump]", {
          x: 0,
          y: 0,
          duration: 0.45,
          ease: "power3.out",
          overwrite: false,
        });
      spark(strokes);
    },
    { scope: svg, dependencies: [strokes, still] },
  );

  useGSAP(
    () => {
      if (!still && bumps > 0) shake();
    },
    { scope: svg, dependencies: [bumps, still] },
  );

  // A trick for each topic.
  useGSAP(
    () => {
      if (still || lastTopic.current === topic) return;
      lastTopic.current = topic;
      const plane = "[data-trick]";
      gsap.killTweensOf(plane);
      gsap.set(plane, {
        x: 0,
        y: 0,
        rotation: 0,
        scale: 1,
        svgOrigin: MIDDLE,
      });
      if (topic === "general") {
        // A loop.
        gsap.to(plane, {
          keyframes: {
            x: [0, 40, 0, -40, 0],
            y: [0, -35, -70, -35, 0],
            rotation: [0, -90, -180, -270, -360],
            easeEach: "none",
          },
          duration: 1.1,
          ease: "power1.inOut",
        });
      } else if (topic === "early-access") {
        // A launch.
        for (let i = 0; i < SPARKS; i++) spark(i, 0.25 + i * 0.03);
        gsap
          .timeline()
          .to(plane, { x: -18, y: 14, duration: 0.25, ease: "power2.out" })
          .to(plane, { x: 60, y: -48, duration: 0.35, ease: "power3.in" })
          .to(plane, { x: 0, y: 0, duration: 0.9, ease: "power3.inOut" });
      } else if (topic === "billing") {
        // Two rolls, like a flipped coin.
        gsap.fromTo(
          plane,
          { scaleY: 1 },
          { scaleY: -1, duration: 0.22, repeat: 3, yoyo: true, ease: "none" },
        );
      } else {
        // Turbulence.
        shake();
      }
    },
    { scope: svg, dependencies: [topic, still] },
  );

  return (
    <svg
      ref={svg}
      aria-hidden
      viewBox="0 0 400 320"
      className={clsx("overflow-visible", className)}
    >
      {DUST.map(({ x, y, size }) => (
        <path
          key={`${x},${y}`}
          d={starPath(size)}
          transform={`translate(${x} ${y})`}
          className="fill-blue-100/30"
        />
      ))}
      {sent && (
        <>
          <path
            d="M70 300C130 270 150 190 215 170S320 110 352 42"
            pathLength={1}
            fill="none"
            strokeWidth={2}
            strokeLinecap="round"
            className="plane-trail stroke-[#ffd057]/60"
          />
          <g transform="translate(352 42)">
            <path d={starPath(30)} className="plane-star fill-[#ffd057]" />
          </g>
        </>
      )}
      <g className={clsx(sent && "plane-fly")}>
        <g data-aim>
          <g transform="translate(130 215)">
            {Array.from({ length: SPARKS }, (_, i) => (
              <path
                key={i}
                data-spark={i}
                d={starPath(6)}
                opacity={0}
                className="fill-[#ffd057]"
              />
            ))}
          </g>
          <g data-trick>
            <g data-jump>
              <g data-float>
                {LINES.map(([a, b]) => (
                  <line
                    key={`${a}-${b}`}
                    x1={STARS[a].x}
                    y1={STARS[a].y}
                    x2={STARS[b].x}
                    y2={STARS[b].y}
                    strokeWidth={1.5}
                    className={clsx(
                      "transition-[stroke] duration-500 motion-reduce:transition-none",
                      Math.max(a, b) < lit
                        ? "stroke-[#ffd057]/80"
                        : "stroke-blue-200/40",
                    )}
                  />
                ))}
                {STARS.map(({ x, y }, i) => (
                  <g key={`${x},${y}`} transform={`translate(${x} ${y})`}>
                    <g data-star>
                      <path
                        d={starPath(i === TIP ? 18 : 10)}
                        className={clsx(
                          "transition duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
                          i < lit
                            ? "fill-[#ffd057]"
                            : "rotate-90 scale-[0.6] fill-blue-100",
                        )}
                      />
                    </g>
                  </g>
                ))}
              </g>
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}
