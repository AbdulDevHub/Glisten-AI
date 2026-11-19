"use client";

import { useState } from "react";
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
 * Hovering or focusing an issue highlights its pin; pressing a pin jumps to
 * its issue.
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
    setActive(number);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
      <div className="min-w-0">
        {images.length > 1 && (
          <div role="group" aria-label="Viewport" className="mb-3 flex gap-2">
            {images.map((item, index) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={index === imageIndex}
                onClick={() => setImageIndex(index)}
                className={clsx(
                  "min-h-11 rounded-full px-4 text-sm outline-none ring-yellow-300 transition-colors focus-visible:ring-2",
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
            className={clsx(
              cardClass,
              "overflow-hidden p-2",
              image.viewport === "mobile" && "mx-auto max-w-sm",
            )}
          >
            <div className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element -- private, auth-checked image route */}
              <img
                src={`/api/critic/image/${image.id}`}
                alt={`${viewportNames[image.viewport]} capture with ${pins.length} pinned issues`}
                width={image.width}
                height={image.height}
                className="block h-auto w-full rounded"
              />
              {pins.map((issue) => (
                <a
                  key={issue.number}
                  href={`#issue-${issue.number}`}
                  onClick={() => setActive(issue.number)}
                  onMouseEnter={() => setActive(issue.number)}
                  onMouseLeave={() => setActive(null)}
                  aria-label={`Issue ${issue.number}: ${issue.title}`}
                  style={{ left: `${issue.x}%`, top: `${issue.y}%` }}
                  className={clsx(
                    "absolute grid size-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-xs font-semibold shadow-lg outline-none ring-white transition-transform focus-visible:ring-2",
                    severityStyles[issue.severity].pin,
                    active === issue.number
                      ? "z-10 scale-125 ring-2"
                      : "ring-0 ring-offset-0",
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

      <section aria-label="Issues" className="grid gap-6">
        {numbered.length === 0 && (
          <p className={clsx(cardClass, "p-4 text-slate-300")}>
            No issues found. Nice work.
          </p>
        )}
        {severities.map((severity) => {
          const group = numbered.filter((issue) => issue.severity === severity);
          if (group.length === 0) return null;
          return (
            <div key={severity}>
              <h2 className="text-sm uppercase tracking-wide text-slate-400">
                {severityStyles[severity].label} · {group.length}
              </h2>
              <ol className="mt-3 grid gap-3">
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
                      "scroll-mt-6 p-4 outline-none transition-colors",
                      active === issue.number && "border-yellow-200/50",
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => showIssue(issue.number)}
                        aria-label={`Show issue ${issue.number} on the image`}
                        className={clsx(
                          "grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold outline-none ring-yellow-300 focus-visible:ring-2",
                          severityStyles[issue.severity].pin,
                        )}
                      >
                        {issue.number}
                      </button>
                      <div className="min-w-0">
                        <h3 className="font-medium text-white">
                          {issue.title}
                        </h3>
                        <p className="mt-1 text-xs capitalize text-slate-400">
                          {issue.category}
                          {images.length > 1 &&
                            ` · ${viewportNames[images[issue.imageIndex]?.viewport ?? "upload"]}`}
                        </p>
                      </div>
                    </div>
                    <p className="mt-3 text-sm text-slate-300">
                      {issue.explanation}
                    </p>
                    <p className="mt-3 rounded-lg border border-slate-100/10 bg-slate-900/60 p-3 text-sm text-slate-200">
                      <span className="text-yellow-200">Fix: </span>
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
