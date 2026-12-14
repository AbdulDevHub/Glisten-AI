"use client";

import { useEffect, useId, useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";

import RunCost, {
  maxQualityHint,
  type Payment,
} from "@/components/billing/RunCost";
import { buttonClass, cardClass, inputClass } from "@/components/critic/styles";
import { MAX_PROMPT } from "@/lib/generator/limits";
import {
  ACCEPTED_IMAGES,
  prepareImage,
  type PreparedImage,
} from "@/lib/prepare-image";

const NEW_PROJECT = "__new";
const CRITIQUE_PROMPT = "Fix every issue from the critique.";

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
  const [error, setError] = useState("");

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
      body.set("width", String(image.width));
      body.set("height", String(image.height));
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
      className={clsx(cardClass, "grid gap-6 p-5 md:p-6")}
    >
      {critique && (
        <p className="rounded-lg border border-yellow-200/30 bg-yellow-100/5 px-4 py-3 text-sm text-yellow-100">
          Starting from the critique of {critique.projectName}: the original
          image and{" "}
          {critique.issueCount === 1
            ? "its 1 issue"
            : `all ${critique.issueCount} issues`}{" "}
          are included.
        </p>
      )}

      <label className="block">
        <span className="text-sm text-slate-300">
          {critique ? "Instructions" : "What should it be?"}
        </span>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={critique ? 3 : 5}
          maxLength={MAX_PROMPT}
          required
          placeholder="A pricing table with three plans, a monthly/yearly toggle, a dark background and the middle plan highlighted"
          className={inputClass}
        />
      </label>

      {!critique && (
        <div className="flex flex-wrap items-center gap-4">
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
          <label
            htmlFor={`${ids}-file`}
            className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-dashed border-slate-100/30 px-5 text-sm text-slate-300 ring-yellow-300 transition-colors hover:border-yellow-200/40 hover:text-white peer-focus-visible:ring-2"
          >
            {image ? "Change reference image" : "Add a reference image"}
          </label>
          {image ? (
            <span className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- local object URL */}
              <img
                src={image.preview}
                alt="Reference"
                className="h-14 w-20 rounded border border-slate-100/20 object-cover object-top"
              />
              <button
                type="button"
                onClick={() => setImage(null)}
                className="min-h-11 text-sm text-blue-200 underline outline-none ring-yellow-300 hover:text-yellow-300 focus-visible:ring-2"
              >
                Remove
              </button>
            </span>
          ) : (
            <span className="text-sm text-slate-400">
              Optional. You can also paste a screenshot.
            </span>
          )}
        </div>
      )}

      {!critique && (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-sm text-slate-300">Project</span>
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
              <span className="text-sm text-slate-300">Project name</span>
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
        </div>
      )}

      <label className="flex items-start gap-3">
        <input
          type="checkbox"
          checked={maxQuality}
          onChange={(e) => setMaxQuality(e.target.checked)}
          className="mt-1 size-4 accent-yellow-300"
        />
        <span>
          <span className="text-white">Max quality</span>
          <span className="block text-sm text-slate-400">
            {maxQualityHint(payment)}
          </span>
        </span>
      </label>

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={sending} className={buttonClass}>
          {sending ? "Starting…" : critique ? "Fix with AI" : "Generate"}
        </button>
        <RunCost payment={payment} action="generate" maxQuality={maxQuality} />
      </div>

      {error && (
        <p role="alert" className="text-red-300">
          {error}
        </p>
      )}
    </form>
  );
}
