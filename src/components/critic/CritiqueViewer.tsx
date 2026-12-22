"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";

import { cardClass, severityStyles } from "@/components/critic/styles";
import {
  severities,
  type CritiqueIssue,
  type Viewport,
} from "@/lib/critic/types";

type Image = { id: string; viewport: Viewport; width: number; height: number };

const viewportNames: Record<Viewport, string> = {
  upload: "Screenshot",
  desktop: "Desktop",
  mobile: "Mobile",
};

/**
 * The critique result: the image(s) with numbered pins, and the issue list.
 * On large screens the image stays beside the list and moves to the issue that
 * is pointed at or focused. Pressing a pin jumps to its issue, and an issue's
 * number to its pin.
 */
export default function CritiqueViewer({
  images,
  issues,
}: {
  images: Image[];
  issues: CritiqueIssue[];
}) {
  const [imageIndex, setImageIndex] = useState(0);
  const [active, setActive] = useState<number | null>(null);

  const pane = useRef<HTMLDivElement>(null);
  /** The issue last chosen in the list, a new object each time. */
  const [chosen, setChosen] = useState<{ number: number } | null>(null);

  // Brings the pin of the chosen issue into view.
  useEffect(() => {
    const box = pane.current;
    if (!chosen || !box) return;
    if (box.scrollHeight <= box.clientHeight) return;
    const pin = box.querySelector<HTMLElement>(`[data-pin="${chosen.number}"]`);
    if (!pin) return;
    const { top, bottom } = box.getBoundingClientRect();
    const place = pin.getBoundingClientRect().top;
    if (place > top + 60 && place < bottom - 60) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    box.scrollBy({
      top: place - top - box.clientHeight / 2,
      behavior: still ? "auto" : "smooth",
    });
  }, [chosen]);

  const numbered = issues.map((issue, index) => ({
    ...issue,
    number: index + 1,
  }));
  const image = images[imageIndex];
  const pins = numbered.filter((issue) => issue.imageIndex === imageIndex);

  function showIssue(number: number) {
    const issue = numbered[number - 1];
    if (issue && issue.imageIndex !== imageIndex)
      setImageIndex(issue.imageIndex);
    setChosen({ number });
    setActive(number);
  }

  /** On small screens the image is above the list, so go back up to it. */
  function goToPin(number: number) {
    showIssue(number);
    requestAnimationFrame(() => {
      const box = pane.current;
      const pin = box?.querySelector(`[data-pin="${number}"]`);
      if (box && box.scrollHeight <= box.clientHeight) {
        pin?.scrollIntoView({ block: "center" });
      }
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start xl:grid-cols-[minmax(0,1fr)_28rem] xl:gap-8">
      <div className="min-w-0 lg:sticky lg:top-6">
        {images.length > 1 && (
          <div role="group" aria-label="Viewport" className="mb-3 flex gap-2">
            {images.map((item, index) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={index === imageIndex}
                onClick={() => setImageIndex(index)}
                className={clsx(
                  "min-h-11 rounded-full px-5 outline-none ring-yellow-300 transition-colors focus-visible:ring-2",
                  index === imageIndex
                    ? "bg-blue-200/10 text-yellow-300"
                    : "text-slate-300 hover:bg-slate-100/5 hover:text-white",
                )}
              >
                {viewportNames[item.viewport]}
              </button>
            ))}
          </div>
        )}

        {image ? (
          <div
            ref={pane}
            className={clsx(
              "rounded-2xl border border-blue-100/15 bg-[#10163f] p-2 [scrollbar-color:rgba(191,219,254,0.35)_transparent] [scrollbar-width:thin] md:p-3 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto lg:overflow-x-hidden",
              image.viewport === "mobile" && "mx-auto max-w-sm",
            )}
          >
            <div className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element -- private, auth-checked image route */}
              <img
                // A new element, so the space is right before the picture loads.
                key={image.id}
                src={`/api/critic/image/${image.id}`}
                alt={`${viewportNames[image.viewport]} capture with ${pins.length} pinned issues`}
                width={image.width}
                height={image.height}
                className="block h-auto w-full rounded-lg"
              />
              {pins.map((issue) => (
                <a
                  key={issue.number}
                  data-pin={issue.number}
                  href={`#issue-${issue.number}`}
                  onClick={() => setActive(issue.number)}
                  onMouseEnter={() => setActive(issue.number)}
                  onMouseLeave={() => setActive(null)}
                  aria-label={`Issue ${issue.number}: ${issue.title}`}
                  style={{ left: `${issue.x}%`, top: `${issue.y}%` }}
                  className={clsx(
                    "absolute grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-sm font-semibold shadow-[0_2px_10px_rgba(7,8,21,0.5)] outline-none ring-white transition duration-200 after:absolute after:-inset-1.5 after:rounded-full focus-visible:ring-2 motion-reduce:transition-none",
                    severityStyles[issue.severity].pin,
                    active === issue.number && "z-10 scale-125 ring-2",
                  )}
                >
                  {issue.number}
                </a>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-slate-400">
            No image was saved for this critique.
          </p>
        )}
      </div>

      <section aria-label="Issues" className="grid min-w-0 gap-8">
        {numbered.length === 0 && (
          <p className={clsx(cardClass, "p-6 text-lg text-slate-200")}>
            No issues found. Nice work.
          </p>
        )}
        {severities.map((severity) => {
          const group = numbered.filter((issue) => issue.severity === severity);
          if (group.length === 0) return null;
          return (
            <div key={severity}>
              <h2 className="flex items-center gap-2.5 text-2xl font-medium tracking-[-0.02em]">
                {severityStyles[severity].label} Severity
                <span className="text-lg text-slate-400">{group.length}</span>
              </h2>
              <ol className="mt-4 grid gap-3">
                {group.map((issue) => (
                  <li
                    key={issue.number}
                    id={`issue-${issue.number}`}
                    tabIndex={-1}
                    onMouseEnter={() => showIssue(issue.number)}
                    onMouseLeave={() => setActive(null)}
                    onFocus={() => showIssue(issue.number)}
                    className={clsx(
                      cardClass,
                      "scroll-mt-6 !rounded-2xl p-5 outline-none transition-colors",
                      active === issue.number &&
                        "!border-[#ffd057]/70 !bg-[#151c52]",
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => goToPin(issue.number)}
                        aria-label={`Show issue ${issue.number} on the image`}
                        className={clsx(
                          "relative grid size-8 shrink-0 place-items-center rounded-full text-sm font-semibold outline-none ring-yellow-300 after:absolute after:-inset-1.5 focus-visible:ring-2",
                          severityStyles[issue.severity].pin,
                        )}
                      >
                        {issue.number}
                      </button>
                      <div className="min-w-0">
                        <h3 className="text-pretty text-lg font-medium leading-snug text-white">
                          {issue.title}
                        </h3>
                        <p className="mt-1 text-sm capitalize text-slate-400">
                          {issue.category}
                          {images.length > 1 &&
                            ` · ${viewportNames[images[issue.imageIndex]?.viewport ?? "upload"]}`}
                        </p>
                      </div>
                    </div>
                    <p className="mt-3 text-pretty text-slate-300">
                      {issue.explanation}
                    </p>
                    <p className="mt-4 text-pretty rounded-xl bg-[#ffd057]/10 p-4 text-slate-100">
                      <span className="font-medium text-[#ffd057]">Fix: </span>
                      {issue.fix}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          );
        })}
      </section>
    </div>
  );
}
