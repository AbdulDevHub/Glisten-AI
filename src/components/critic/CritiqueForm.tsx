"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";

import { buttonClass, cardClass, inputClass } from "@/components/critic/styles";

type Project = { id: string; name: string };
type Prepared = { blob: Blob; width: number; height: number; preview: string };

const NEW_PROJECT = "__new";
const MAX_EDGE = 2400;
const MAX_UPLOAD_BYTES = 3.5 * 1024 * 1024;
const ACCEPTED = ["image/png", "image/jpeg", "image/webp"];

/**
 * New critique: a screenshot (drop, pick or paste) or a public URL, a project
 * to save it in, and the Max quality toggle. Large images are scaled down in
 * the browser so uploads stay under the server's body limit.
 */
export default function CritiqueForm({
  projects,
  defaultProjectId,
}: {
  projects: Project[];
  defaultProjectId?: string;
}) {
  const router = useRouter();
  const ids = useId();
  const fileInput = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<"upload" | "url">("upload");
  const [image, setImage] = useState<Prepared | null>(null);
  const [url, setUrl] = useState("");
  const [projectId, setProjectId] = useState(
    defaultProjectId && projects.some((p) => p.id === defaultProjectId)
      ? defaultProjectId
      : NEW_PROJECT,
  );
  const [projectName, setProjectName] = useState("");
  const [maxQuality, setMaxQuality] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [status, setStatus] = useState<"idle" | "running">("idle");
  const [error, setError] = useState("");

  const acceptFile = useCallback(async (file: File | null | undefined) => {
    if (!file) return;
    if (!ACCEPTED.includes(file.type)) {
      setError("Use a PNG, JPEG or WebP image.");
      return;
    }
    setError("");
    try {
      const prepared = await prepareImage(file);
      setImage((previous) => {
        if (previous) URL.revokeObjectURL(previous.preview);
        return prepared;
      });
      setMode("upload");
    } catch {
      setError("That image couldn't be read.");
    }
  }, []);

  // Paste a screenshot anywhere on the page.
  useEffect(() => {
    function onPaste(event: ClipboardEvent) {
      const file = Array.from(event.clipboardData?.files ?? []).find((f) =>
        ACCEPTED.includes(f.type),
      );
      if (file) {
        event.preventDefault();
        void acceptFile(file);
      }
    }
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [acceptFile]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const body = new FormData();
    if (mode === "upload") {
      if (!image) {
        setError("Add a screenshot first.");
        return;
      }
      body.set(
        "file",
        image.blob,
        `screenshot.${image.blob.type.split("/")[1]}`,
      );
      body.set("width", String(image.width));
      body.set("height", String(image.height));
    } else {
      if (!url.trim()) {
        setError("Enter a page URL.");
        return;
      }
      body.set("url", normaliseUrl(url));
    }
    if (projectId === NEW_PROJECT) body.set("projectName", projectName);
    else body.set("projectId", projectId);
    body.set("maxQuality", String(maxQuality));

    setStatus("running");
    try {
      const response = await fetch("/api/critic", { method: "POST", body });
      const data = (await response.json().catch(() => ({}))) as {
        critiqueId?: string;
        error?: string;
      };
      if (!response.ok || !data.critiqueId) {
        throw new Error(
          data.error ?? "The critique couldn't start. Try again.",
        );
      }
      router.push(`/app/critic/${data.critiqueId}`);
      router.refresh();
    } catch (err) {
      setStatus("idle");
      setError(err instanceof Error ? err.message : "Something went wrong.");
    }
  }

  const running = status === "running";

  return (
    <form
      onSubmit={onSubmit}
      className={clsx(cardClass, "grid gap-6 p-5 md:p-6")}
    >
      <div role="group" aria-label="What to critique" className="flex gap-2">
        {(
          [
            ["upload", "Screenshot"],
            ["url", "Page URL"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={mode === value}
            onClick={() => setMode(value)}
            className={clsx(
              "min-h-11 rounded-full px-4 text-sm outline-none ring-yellow-300 transition-colors focus-visible:ring-2",
              mode === value
                ? "bg-blue-200/10 text-yellow-300"
                : "text-slate-300 hover:bg-slate-100/5 hover:text-white",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === "upload" ? (
        <div>
          <input
            ref={fileInput}
            type="file"
            accept={ACCEPTED.join(",")}
            className="sr-only"
            id={`${ids}-file`}
            onChange={(e) => void acceptFile(e.target.files?.[0])}
          />
          <label
            htmlFor={`${ids}-file`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              void acceptFile(e.dataTransfer.files[0]);
            }}
            className={clsx(
              "flex min-h-48 cursor-pointer flex-col items-center justify-center gap-3 rounded-lg border border-dashed p-4 text-center transition-colors",
              dragging
                ? "border-yellow-200/60 bg-yellow-100/5"
                : "border-slate-100/20 hover:border-yellow-200/40",
            )}
          >
            {image ? (
              // eslint-disable-next-line @next/next/no-img-element -- local blob preview
              <img
                src={image.preview}
                alt="Screenshot to critique"
                className="max-h-72 w-auto rounded border border-slate-100/10"
              />
            ) : (
              <>
                <span className="text-white">
                  Drop a screenshot, click to choose one, or paste it
                </span>
                <span className="text-sm text-slate-400">
                  PNG, JPEG or WebP. Large images are scaled to {MAX_EDGE}px.
                </span>
              </>
            )}
          </label>
          {image && (
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className="mt-2 text-sm text-blue-200 underline hover:text-yellow-300"
            >
              Choose a different image
            </button>
          )}
        </div>
      ) : (
        <label className="block">
          <span className="text-sm text-slate-300">Page URL</span>
          <input
            type="text"
            inputMode="url"
            autoComplete="url"
            placeholder="https://example.com"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className={inputClass}
          />
          <span className="mt-2 block text-sm text-slate-400">
            Captured at a desktop and a mobile width. The page must be public.
          </span>
        </label>
      )}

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
              placeholder={
                mode === "url" ? "Defaults to the site name" : "Untitled design"
              }
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              className={inputClass}
            />
          </label>
        )}
      </div>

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
            Uses Claude Opus instead of Sonnet. Slower, and will cost twice as
            much once billing launches.
          </span>
        </span>
      </label>

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={running} className={buttonClass}>
          {running ? "Reviewing…" : "Run critique"}
        </button>
        {running && (
          <p role="status" className="text-sm text-slate-400">
            {mode === "url" ? "Capturing the page, then reviewing. " : ""}This
            usually takes under a minute.
          </p>
        )}
      </div>

      {error && (
        <p role="alert" className="text-red-300">
          {error}
        </p>
      )}
    </form>
  );
}

function normaliseUrl(value: string) {
  const trimmed = value.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

/** Keeps small images as they are; scales big ones down to JPEG. */
async function prepareImage(file: File): Promise<Prepared> {
  const bitmap = await createImageBitmap(file);
  const { width, height } = bitmap;
  const scale = Math.min(1, MAX_EDGE / Math.max(width, height));

  if (scale === 1 && file.size <= MAX_UPLOAD_BYTES) {
    bitmap.close();
    return { blob: file, width, height, preview: URL.createObjectURL(file) };
  }

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas unavailable");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (result) =>
        result ? resolve(result) : reject(new Error("Encode failed")),
      "image/jpeg",
      0.9,
    ),
  );
  return {
    blob,
    width: canvas.width,
    height: canvas.height,
    preview: URL.createObjectURL(blob),
  };
}
