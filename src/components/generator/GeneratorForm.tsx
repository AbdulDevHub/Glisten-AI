"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";

import RunCost, {
  maxQualityHint,
  type Payment,
} from "@/components/billing/RunCost";
import SkyPanel from "@/components/app/SkyPanel";
import {
  buttonClass,
  inputClass,
  primaryButtonClass,
} from "@/components/critic/styles";
import ComponentSketch, {
  type SketchName,
} from "@/components/generator/ComponentSketch";
import { starPath } from "@/components/pricing/geometry";
import { MAX_PROMPT } from "@/lib/generator/limits";
import {
  ACCEPTED_IMAGES,
  prepareImage,
  type PreparedImage,
} from "@/lib/prepare-image";

const NEW_PROJECT = "__new";
const CRITIQUE_PROMPT = "Fix every issue from the critique.";

/** Requests to start from. Choosing one fills the box, ready to change. */
const IDEAS: { name: string; sketch: SketchName; prompt: string }[] = [
  {
    name: "Pricing Table",
    sketch: "pricing",
    prompt:
      "A pricing table with three plans, a monthly/yearly toggle, a dark background and the middle plan highlighted",
  },
  {
    name: "Sign-In Form",
    sketch: "signIn",
    prompt:
      "A sign-in form with email and password, a show password button, clear error messages and a link to reset the password",
  },
  {
    name: "Dashboard",
    sketch: "stats",
    prompt:
      "A dashboard with four numbers along the top, a line chart of the last 30 days and a table of recent orders",
  },
  {
    name: "Hero Section",
    sketch: "hero",
    prompt:
      "A hero section for a neighbourhood bakery, with a short headline, one button, opening hours and a large picture on the right",
  },
];

export type SourceCritique = {
  id: string;
  projectName: string;
  issueCount: number;
};

/**
 * Starts a generation from a prompt, with an optional reference image or a
 * critique ("Fix with AI"). The workspace page then builds version 1.
 */
export default function GeneratorForm({
  teamId,
  projects,
  defaultProjectId,
  critique,
  payment,
}: {
  /** The workspace it was opened in; null for the personal one. */
  teamId: string | null;
  projects: { id: string; name: string }[];
  defaultProjectId?: string;
  critique?: SourceCritique;
  payment: Payment;
}) {
  const router = useRouter();
  const ids = useId();
  const promptBox = useRef<HTMLTextAreaElement>(null);
  const [prompt, setPrompt] = useState(critique ? CRITIQUE_PROMPT : "");
  const [image, setImage] = useState<PreparedImage | null>(null);
  const [projectId, setProjectId] = useState(
    defaultProjectId && projects.some((p) => p.id === defaultProjectId)
      ? defaultProjectId
      : NEW_PROJECT,
  );
  const [projectName, setProjectName] = useState("");
  const [maxQuality, setMaxQuality] = useState(false);
  const [sending, setSending] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  /** Ideas only replace an empty box or another idea, never someone's words. */
  const canSwap = !prompt.trim() || IDEAS.some((i) => i.prompt === prompt);

  async function acceptFile(file: File | null | undefined) {
    if (!file) return;
    if (!ACCEPTED_IMAGES.includes(file.type)) {
      setError("Use a PNG, JPEG or WebP image.");
      return;
    }
    setError("");
    try {
      setImage(await prepareImage(file));
    } catch {
      setError("That image couldn't be read.");
    }
  }

  // Frees the old thumbnail when it's replaced, removed or left behind.
  useEffect(
    () => () => {
      if (image) URL.revokeObjectURL(image.preview);
    },
    [image],
  );

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!prompt.trim()) {
      setError("Describe what you want first.");
      return;
    }

    const body = new FormData();
    body.set("prompt", prompt);
    body.set("maxQuality", String(maxQuality));
    if (teamId) body.set("teamId", teamId);
    if (critique) body.set("critiqueId", critique.id);
    else if (projectId === NEW_PROJECT) body.set("projectName", projectName);
    else body.set("projectId", projectId);
    if (image) {
      body.set("file", image.blob, "reference");
    }

    setSending(true);
    try {
      const response = await fetch("/api/generator", { method: "POST", body });
      const data = (await response.json().catch(() => ({}))) as {
        generationId?: string;
        error?: string;
      };
      if (!response.ok || !data.generationId) {
        throw new Error(data.error ?? "This couldn't start. Try again.");
      }
      router.push(`/app/generator/${data.generationId}`);
    } catch (err) {
      setSending(false);
      setError(err instanceof Error ? err.message : "Something went wrong.");
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      onDragOver={(event) => {
        if (critique || !event.dataTransfer.types.includes("Files")) return;
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(event) => {
        // Moving between the form's own parts isn't leaving it.
        if (event.currentTarget.contains(event.relatedTarget as Node | null))
          return;
        setDragging(false);
      }}
      onDrop={(event) => {
        if (critique || !event.dataTransfer.files.length) return;
        event.preventDefault();
        setDragging(false);
        void acceptFile(event.dataTransfer.files[0]);
      }}
      onPaste={(event) => {
        if (critique) return;
        const file = Array.from(event.clipboardData.files).find((f) =>
          ACCEPTED_IMAGES.includes(f.type),
        );
        if (file) {
          event.preventDefault();
          void acceptFile(file);
        }
      }}
    >
      <SkyPanel className="grid gap-8 p-5 md:p-8 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <div
            className={clsx(
              "flex flex-1 flex-col rounded-3xl p-5 ring-yellow-300/70 transition-colors focus-within:ring-2 md:p-6",
              dragging ? "bg-[#ffd057]/15" : "bg-[#070a24]/60",
            )}
          >
            {critique && <CritiqueStars critique={critique} />}
            <label className="flex flex-1 flex-col">
              <span className="text-2xl font-medium tracking-[-0.02em] md:text-3xl">
                {critique ? "Instructions" : "What Should It Be?"}
              </span>
              <textarea
                ref={promptBox}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                rows={critique ? 3 : 5}
                maxLength={MAX_PROMPT}
                required
                placeholder="A booking form with a calendar, two time slots and a summary of the price"
                className="mt-3 min-h-32 w-full flex-1 resize-none bg-transparent text-lg leading-relaxed text-white outline-none [scrollbar-width:thin] placeholder:text-slate-400"
              />
            </label>
            {!critique && (
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3">
                <input
                  type="file"
                  accept={ACCEPTED_IMAGES.join(",")}
                  id={`${ids}-file`}
                  className="peer sr-only"
                  onChange={(e) => {
                    void acceptFile(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                {image && (
                  // eslint-disable-next-line @next/next/no-img-element -- local object URL
                  <img
                    src={image.preview}
                    alt="Reference"
                    className="h-14 w-20 rounded-lg object-cover object-top"
                  />
                )}
                <label
                  htmlFor={`${ids}-file`}
                  className={clsx(
                    buttonClass,
                    "cursor-pointer peer-focus-visible:ring-2",
                  )}
                >
                  {image ? "Change reference image" : "Add a reference image"}
                </label>
                {image ? (
                  <button
                    type="button"
                    onClick={() => {
                      setImage(null);
                      promptBox.current?.focus();
                    }}
                    className="min-h-11 rounded px-1 font-medium text-blue-200 outline-none ring-yellow-300 transition-colors hover:text-yellow-300 focus-visible:ring-2"
                  >
                    Remove
                  </button>
                ) : (
                  <span className="text-sm text-blue-100/80">
                    Optional. You can also drop or paste one.
                  </span>
                )}
              </div>
            )}
          </div>

          {!critique && (
            <div role="group" aria-labelledby={`${ids}-ideas`}>
              <p id={`${ids}-ideas`} className="font-medium">
                Or Start From an Idea
              </p>
              <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {IDEAS.map((idea) => {
                  const chosen = prompt === idea.prompt;
                  return (
                    <li key={idea.name}>
                      <button
                        type="button"
                        aria-pressed={chosen}
                        disabled={!canSwap}
                        onClick={() => {
                          setPrompt(idea.prompt);
                          promptBox.current?.focus();
                        }}
                        className={clsx(
                          "w-full rounded-2xl p-3 text-center text-sm outline-none ring-yellow-300 transition-colors focus-visible:ring-2 disabled:opacity-40",
                          chosen
                            ? "bg-[#ffd057] text-[#0b0d24]"
                            : "bg-[#070a24]/40 text-blue-100 enabled:hover:bg-[#070a24]/70 enabled:hover:text-[#ffd057]",
                        )}
                      >
                        <ComponentSketch
                          name={idea.sketch}
                          className="mx-auto w-24"
                        />
                        <span className="mt-2 block font-medium">
                          {idea.name}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          {!critique && (
            <>
              <label className="block">
                <span className="font-medium">Project</span>
                <select
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className={inputClass}
                >
                  <option value={NEW_PROJECT}>New project</option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </select>
              </label>
              {projectId === NEW_PROJECT && (
                <label className="block">
                  <span className="font-medium">Project Name</span>
                  <input
                    type="text"
                    maxLength={80}
                    placeholder="Defaults to your request"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    className={inputClass}
                  />
                </label>
              )}
            </>
          )}
          <label className="flex cursor-pointer items-start justify-between gap-4">
            <span>
              <span className="block font-medium">Max Quality</span>
              <span className="mt-1 block text-sm text-blue-100/80">
                {maxQualityHint(payment)}
              </span>
            </span>
            <input
              type="checkbox"
              role="switch"
              checked={maxQuality}
              onChange={(e) => setMaxQuality(e.target.checked)}
              className="star-switch"
            />
          </label>

          <div className="mt-auto grid gap-3">
            <button
              type="submit"
              disabled={sending}
              className={clsx(primaryButtonClass, "w-full text-lg")}
            >
              {sending ? "Starting…" : critique ? "Fix with AI" : "Generate"}
            </button>
            <RunCost
              payment={payment}
              action="generate"
              maxQuality={maxQuality}
              className="!text-blue-100/80"
            />
            {error && (
              <p role="alert" className="text-red-300">
                {error}
              </p>
            )}
          </div>
        </div>
      </SkyPanel>
    </form>
  );
}

/** What comes along from the critique: one star per issue. */
function CritiqueStars({ critique }: { critique: SourceCritique }) {
  return (
    <div className="mb-6 rounded-2xl bg-[#ffd057]/10 p-4">
      {critique.issueCount > 0 && (
        <svg
          aria-hidden
          viewBox={`0 0 ${critique.issueCount * 22} 22`}
          className="h-5 max-w-full fill-[#ffd057]"
        >
          {Array.from({ length: critique.issueCount }, (_, i) => (
            <path
              key={i}
              d={starPath(10)}
              transform={`translate(${i * 22 + 11} 11)`}
            />
          ))}
        </svg>
      )}
      <p className="mt-2 text-pretty text-blue-50">
        Starting from the critique of {critique.projectName}: the original image
        and{" "}
        {critique.issueCount === 1
          ? "its 1 issue"
          : `all ${critique.issueCount} issues`}{" "}
        are included.
      </p>
    </div>
  );
}
