"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";

import RunCost, {
  maxQualityHint,
  type Payment,
} from "@/components/billing/RunCost";
import SkyPanel from "@/components/app/SkyPanel";
import Reviewing from "@/components/critic/Reviewing";
import {
  buttonClass,
  inputClass,
  primaryButtonClass,
} from "@/components/critic/styles";
import { starPath } from "@/components/pricing/geometry";
import {
  ACCEPTED_IMAGES as ACCEPTED,
  prepareImage,
  type PreparedImage,
} from "@/lib/prepare-image";

type Project = { id: string; name: string };

const NEW_PROJECT = "__new";

/**
 * New critique: a screenshot (drop, pick or paste) or a public URL, a project
 * to save it in, and the Max quality switch. A screenshot takes the place of
 * the URL field until it's removed. Large images are scaled down in
 * the browser so uploads stay under the server's body limit.
 */
export default function CritiqueForm({
  teamId,
  projects,
  defaultProjectId,
  payment,
}: {
  /** The workspace it was opened in; null for the personal one. */
  teamId: string | null;
  projects: Project[];
  defaultProjectId?: string;
  payment: Payment;
}) {
  const router = useRouter();
  const ids = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const submitButton = useRef<HTMLButtonElement>(null);

  const [image, setImage] = useState<PreparedImage | null>(null);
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
    } catch {
      setError("That image couldn't be read.");
    }
  }, []);

  // Paste a screenshot anywhere on the page, except while one is reviewed.
  useEffect(() => {
    if (status === "running") return;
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
  }, [acceptFile, status]);

  // The field someone pressed Enter in is gone during a run, so after a failed
  // one the keyboard goes to the button that tries again.
  useEffect(() => {
    if (
      error &&
      status === "idle" &&
      document.activeElement === document.body
    ) {
      submitButton.current?.focus({ preventScroll: true });
    }
  }, [error, status]);

  function removeImage() {
    if (image) URL.revokeObjectURL(image.preview);
    setImage(null);
    // The same file can be chosen again.
    if (fileInput.current) fileInput.current.value = "";
    fileInput.current?.focus();
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const body = new FormData();
    if (image) {
      body.set(
        "file",
        image.blob,
        `screenshot.${image.blob.type.split("/")[1]}`,
      );
    } else if (url.trim()) {
      body.set("url", normaliseUrl(url));
    } else {
      setError("Add a screenshot or a page URL first.");
      return;
    }
    if (projectId === NEW_PROJECT) body.set("projectName", projectName);
    else body.set("projectId", projectId);
    body.set("maxQuality", String(maxQuality));
    if (teamId) body.set("teamId", teamId);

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
    <form onSubmit={onSubmit}>
      <SkyPanel className="grid gap-8 p-5 md:p-8 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="flex min-w-0 flex-col gap-5">
          {running ? (
            <Reviewing
              preview={image?.preview}
              address={url.trim().replace(/^https?:\/\//i, "")}
            />
          ) : (
            <>
              <input
                ref={fileInput}
                type="file"
                accept={ACCEPTED.join(",")}
                className="peer sr-only"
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
                  "group relative grid min-h-72 flex-1 cursor-pointer place-items-center rounded-3xl p-8 text-center ring-yellow-300 transition-colors peer-focus-visible:ring-2",
                  dragging
                    ? "bg-[#ffd057]/15"
                    : "bg-[#070a24]/40 hover:bg-[#070a24]/60",
                )}
              >
                <Viewfinder closed={dragging} />
                {image ? (
                  // eslint-disable-next-line @next/next/no-img-element -- local blob preview
                  <img
                    src={image.preview}
                    alt="Screenshot to critique"
                    className="max-h-80 w-auto rounded-xl shadow-2xl"
                  />
                ) : (
                  <span>
                    <svg
                      aria-hidden
                      viewBox="-24 -24 48 48"
                      className={clsx(
                        "mx-auto size-12 fill-[#ffd057] transition-transform duration-300 group-hover:rotate-90 motion-reduce:transition-none",
                        dragging && "rotate-90 scale-125",
                      )}
                    >
                      <path d={starPath(24)} />
                    </svg>
                    <span className="mt-4 block text-balance text-2xl font-medium tracking-[-0.02em] md:text-3xl">
                      {dragging ? "Let Go to Add It" : "Drop a Screenshot"}
                    </span>
                    <span className="mt-2 block text-balance text-blue-100">
                      Or click to choose one, or paste it. PNG, JPEG or WebP.
                    </span>
                  </span>
                )}
              </label>
              {image ? (
                <button
                  type="button"
                  onClick={removeImage}
                  className={clsx(buttonClass, "self-start")}
                >
                  Remove screenshot
                </button>
              ) : (
                <label className="block">
                  <span className="font-medium">Or Enter a Page URL</span>
                  <input
                    type="text"
                    inputMode="url"
                    autoComplete="url"
                    placeholder="https://example.com"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    className={clsx(inputClass, "min-h-12")}
                  />
                  <span className="mt-2 block text-sm text-blue-100/80">
                    Captured at a desktop and a mobile width. The page must be
                    public.
                  </span>
                </label>
              )}
            </>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <fieldset disabled={running} className="contents">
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
                  placeholder={
                    !image && url.trim()
                      ? "Defaults to the site name"
                      : "Untitled design"
                  }
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  className={inputClass}
                />
              </label>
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
          </fieldset>

          <div className="mt-auto grid gap-3">
            <button
              ref={submitButton}
              type="submit"
              disabled={running}
              className={clsx(primaryButtonClass, "w-full text-lg")}
            >
              {running ? "Reviewing…" : "Run critique"}
            </button>
            {running ? (
              <p role="status" className="text-sm text-blue-100">
                {image ? "" : "Capturing the page, then reviewing. "}This
                usually takes under a minute.
              </p>
            ) : (
              <RunCost
                payment={payment}
                action="critique"
                maxQuality={maxQuality}
                className="!text-blue-100/80"
              />
            )}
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

/** Corner marks around the drop area. They close in while a file is over it. */
function Viewfinder({ closed }: { closed: boolean }) {
  return (
    <span
      aria-hidden
      className={clsx(
        "pointer-events-none absolute transition-all duration-300 motion-reduce:transition-none",
        closed
          ? "inset-7 text-[#ffd057]"
          : "inset-4 text-blue-100/60 group-hover:inset-5 group-hover:text-[#ffd057]",
      )}
    >
      {[
        "left-0 top-0 rounded-tl-xl border-l-2 border-t-2",
        "right-0 top-0 rounded-tr-xl border-r-2 border-t-2",
        "bottom-0 left-0 rounded-bl-xl border-b-2 border-l-2",
        "bottom-0 right-0 rounded-br-xl border-b-2 border-r-2",
      ].map((corner) => (
        <span
          key={corner}
          className={`absolute size-8 border-current ${corner}`}
        />
      ))}
    </span>
  );
}

function normaliseUrl(value: string) {
  const trimmed = value.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}
