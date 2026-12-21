"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";

import RunCost, { type Payment } from "@/components/billing/RunCost";
import { buttonClass, cardClass, inputClass } from "@/components/critic/styles";
import CodeView from "@/components/generator/CodeView";
import PreviewFrame, {
  type PreviewWidth,
} from "@/components/generator/PreviewFrame";
import { MAX_PROMPT } from "@/lib/generator/limits";
import { buildPreviewDocument } from "@/lib/generator/preview";
import { parseReply } from "@/lib/generator/reply";
import type { RunEvent } from "@/lib/generator/run";

export type WorkspaceVersion = {
  number: number;
  baseNumber: number | null;
  prompt: string;
  reply: string | null;
  code: string | null;
  status: "queued" | "running" | "done" | "failed" | "stopped";
  error: string | null;
  hasReference: boolean;
  /** Asked for by whoever is looking. Only they can start it. */
  mine: boolean;
  /** Who asked for it, in a team. */
  author: string | null;
};

/** How often to ask about a run this page isn't receiving. */
const POLL_MS = 4000;

/** After Stop, the run needs a moment to end and give its credits back. */
const STOP_MS = 3000;

const tabClass = (active: boolean) =>
  clsx(
    "min-h-11 rounded-full px-4 text-sm outline-none ring-yellow-300 transition-colors focus-visible:ring-2",
    active
      ? "bg-blue-200/10 text-yellow-300"
      : "text-slate-300 hover:bg-slate-100/5 hover:text-white",
  );

/**
 * The generator's chat, versions, live code and preview. A queued version
 * (new, or just sent from the chat) starts building as soon as it's shown to
 * the person who asked for it. It keeps building when the page closes; a page
 * opened meanwhile asks the server until it's finished.
 */
export default function GeneratorWorkspace({
  generationId,
  title,
  initialVersions,
  payment,
}: {
  generationId: string;
  title: string;
  initialVersions: WorkspaceVersion[];
  /** Null when this person can look but not run. */
  payment: Payment | null;
}) {
  const canRun = payment !== null;
  const router = useRouter();
  const [versions, setVersions] = useState(initialVersions);
  const [selected, setSelected] = useState(
    () =>
      (initialVersions.findLast((v) => v.code) ?? initialVersions.at(-1))
        ?.number ?? 1,
  );
  const [live, setLive] = useState<{ number: number; text: string } | null>(
    null,
  );
  const [tab, setTab] = useState<"preview" | "code">("preview");
  const [width, setWidth] = useState<PreviewWidth>("desktop");
  const [message, setMessage] = useState("");
  const [maxQuality, setMaxQuality] = useState(false);
  const [sending, setSending] = useState(false);
  const [stopping, setStopping] = useState(false);
  const [error, setError] = useState("");
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);

  const version = versions.find((v) => v.number === selected);
  const queued = versions.find((v) => v.status === "queued" && v.mine)?.number;
  const running = versions.find((v) => v.status === "running");
  // Running on the server, but its stream goes to another page (or got lost).
  const away = live === null ? running?.number : undefined;
  const busy =
    live !== null || queued !== undefined || running !== undefined || sending;
  const streaming = live?.number === selected;
  const code = streaming ? parseReply(live.text).code : (version?.code ?? "");
  const ready = Boolean(code) && !streaming;

  const patch = useCallback(
    (number: number, values: Partial<WorkspaceVersion>) =>
      setVersions((all) =>
        all.map((v) => (v.number === number ? { ...v, ...values } : v)),
      ),
    [],
  );

  const run = useCallback(
    async (number: number) => {
      const abort = new AbortController();
      controller.current = abort;
      setSelected(number);
      setTab("code");
      setLive({ number, text: "" });
      patch(number, { status: "running" });

      let text = "";
      const handle = (event: RunEvent) => {
        if (event.type === "delta") {
          text += event.text;
          setLive({ number, text });
          return;
        }
        if (event.type === "done") {
          patch(number, {
            status: "done",
            reply: event.note,
            code: event.code,
          });
          setTab("preview");
        } else if (event.type === "error") {
          patch(number, { status: "failed", error: event.message });
        } else {
          patch(number, { status: "stopped" });
        }
      };

      try {
        const response = await fetch(`/api/generator/${generationId}/run`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ number }),
          signal: abort.signal,
        });
        // Another tab already started it: the version stays "running" here,
        // so the page asks the server how it's going.
        if (response.status === 409) return;
        if (!response.ok || !response.body) {
          const data = (await response.json().catch(() => ({}))) as {
            error?: string;
          };
          throw new RefusedError(
            data.error ?? "This couldn't start. Try again.",
          );
        }
        const reader = response.body
          .pipeThrough(new TextDecoderStream())
          .getReader();
        let buffer = "";
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += value;
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) handle(JSON.parse(line) as RunEvent);
        }
      } catch (err) {
        // A lost connection (or a closed page) doesn't end the run, so only a
        // refusal from the server counts as a failure.
        if (err instanceof RefusedError) {
          handle({ type: "error", message: err.message });
        }
      } finally {
        if (controller.current === abort) controller.current = null;
        setLive(null);
        // Keeps the cached page in step for back/forward navigation.
        if (!abort.signal.aborted) router.refresh();
      }
    },
    [generationId, patch, router],
  );

  useEffect(() => {
    if (queued === undefined || !canRun) return;
    // Deferred so React's development double-mount can't start it twice.
    const timer = setTimeout(() => void run(queued));
    return () => clearTimeout(timer);
  }, [queued, canRun, run]);

  // Shows the newest version when the chat is taller than its column.
  const count = versions.length;
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [count]);

  // Ends the stream to this page. The run itself goes on.
  useEffect(() => () => controller.current?.abort(), []);

  useEffect(() => {
    if (away === undefined) return;
    let left = false;
    let timer: ReturnType<typeof setTimeout>;
    const check = async () => {
      try {
        const response = await fetch(
          `/api/generator/${generationId}/run?number=${away}`,
        );
        if (left) return;
        if (response.ok) {
          const now = (await response.json()) as Pick<
            WorkspaceVersion,
            "status" | "reply" | "code" | "error"
          >;
          if (left) return;
          if (now.status !== "running") {
            // "queued" means the request to start it never arrived.
            patch(away, now);
            if (now.code) {
              setSelected(away);
              setTab("preview");
            }
            router.refresh();
            return;
          }
        } else if (response.status === 401 || response.status === 404) {
          // Signed out, deleted, or no longer in the team: asking again won't help.
          patch(away, {
            status: "failed",
            error: "This version can't be opened any more. Refresh the page.",
          });
          return;
        }
      } catch {
        // Offline: the next check tries again.
      }
      if (!left) timer = setTimeout(() => void check(), POLL_MS);
    };
    timer = setTimeout(() => void check(), POLL_MS);
    return () => {
      left = true;
      clearTimeout(timer);
    };
  }, [away, generationId, patch, router]);

  async function stop(number: number) {
    setError("");
    setStopping(true);
    try {
      const response = await fetch(`/api/generator/${generationId}/run`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ number }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        status?: WorkspaceVersion["status"];
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error ?? "This couldn't be stopped. Try again.");
      }
      // Otherwise it finished first, and its result is on the way.
      if (data.status === "stopped") {
        controller.current?.abort();
        await new Promise((resolve) => setTimeout(resolve, STOP_MS));
        patch(number, { status: "stopped" });
        // Shows the settled balance.
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setStopping(false);
    }
  }

  async function send(prompt: string, baseNumber: number | null) {
    if (busy || !prompt.trim()) return false;
    setError("");
    setSending(true);
    const body = new FormData();
    body.set("generationId", generationId);
    body.set("prompt", prompt);
    body.set("maxQuality", String(maxQuality));
    if (baseNumber !== null) body.set("baseNumber", String(baseNumber));
    try {
      const response = await fetch("/api/generator", { method: "POST", body });
      const data = (await response.json().catch(() => ({}))) as {
        number?: number;
        error?: string;
      };
      const { number } = data;
      if (!response.ok || !number) {
        throw new Error(data.error ?? "This couldn't be sent. Try again.");
      }
      if (number !== (versions.at(-1)?.number ?? 0) + 1) {
        // A teammate added versions meanwhile. This one starts on the reload.
        window.location.reload();
        return true;
      }
      setVersions((all) => [
        ...all,
        {
          number,
          baseNumber,
          prompt: prompt.trim(),
          reply: null,
          code: null,
          status: "queued",
          error: null,
          hasReference: baseNumber === null && Boolean(all[0]?.hasReference),
          mine: true,
          author: all[0]?.author ?? null,
        },
      ]);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      return false;
    } finally {
      setSending(false);
    }
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (version?.code && (await send(message, version.number))) setMessage("");
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Your browser blocked copying. Use Download TSX instead.");
    }
  }

  async function downloadHtml() {
    try {
      const html = await buildPreviewDocument(code, {
        title,
        standalone: true,
      });
      download(`${fileName(title)}.html`, html, "text/html");
    } catch {
      setError(
        "This version doesn't compile, so it can't be exported as HTML.",
      );
    }
  }

  return (
    <div
      data-wide
      className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]"
    >
      <section
        aria-label="Chat"
        className="order-2 flex min-w-0 flex-col gap-4 lg:order-1 lg:h-[46rem]"
      >
        <ol
          ref={list}
          className="grid min-h-0 grid-cols-1 content-start gap-3 lg:overflow-y-auto lg:pr-1"
        >
          {versions.map((v) => (
            <li
              key={v.number}
              className={clsx(
                cardClass,
                "p-4 transition-colors",
                v.number === selected && "border-yellow-200/50",
              )}
            >
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  aria-pressed={v.number === selected}
                  onClick={() => setSelected(v.number)}
                  className="-my-2 min-h-11 text-sm text-blue-200 underline-offset-4 outline-none ring-yellow-300 hover:text-yellow-300 hover:underline focus-visible:ring-2 aria-pressed:text-yellow-300"
                >
                  Version {v.number}
                </button>
                {v.baseNumber !== null && v.baseNumber !== v.number - 1 && (
                  <span className="text-xs text-slate-400">
                    from version {v.baseNumber}
                  </span>
                )}
              </div>
              <p className="mt-1 whitespace-pre-wrap break-words text-sm text-white">
                {v.prompt}
              </p>
              {v.author && (
                <p className="mt-1 break-words text-xs text-slate-400">
                  {v.mine ? "You" : v.author}
                </p>
              )}
              {v.hasReference && (
                <p className="mt-1 text-xs text-slate-400">
                  With a reference image
                </p>
              )}
              <VersionNote
                version={v}
                liveNote={
                  live?.number === v.number ? parseReply(live.text).note : ""
                }
              />
              {(v.status === "failed" || v.status === "stopped") && canRun && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void send(v.prompt, v.baseNumber)}
                  className="mt-1 min-h-11 text-sm text-blue-200 underline outline-none ring-yellow-300 hover:text-yellow-300 focus-visible:ring-2 disabled:opacity-60"
                >
                  Try again
                </button>
              )}
            </li>
          ))}
        </ol>

        {payment && (
          <form onSubmit={onSubmit} className="mt-auto grid gap-3">
            <label className="block">
              <span className="text-sm text-slate-300">
                {version?.code
                  ? `Change version ${version.number}`
                  : "Ask for a change"}
              </span>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (
                    e.key === "Enter" &&
                    !e.shiftKey &&
                    !e.nativeEvent.isComposing
                  ) {
                    e.preventDefault();
                    e.currentTarget.form?.requestSubmit();
                  }
                }}
                rows={3}
                maxLength={MAX_PROMPT}
                placeholder="Make the header sticky"
                className={inputClass}
              />
            </label>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex min-h-11 items-center gap-2 text-sm text-slate-300">
                <input
                  type="checkbox"
                  checked={maxQuality}
                  onChange={(e) => setMaxQuality(e.target.checked)}
                  className="size-4 accent-yellow-300"
                />
                Max quality
              </label>
              {running?.mine ? (
                <button
                  type="button"
                  disabled={stopping}
                  onClick={() => void stop(running.number)}
                  className={buttonClass}
                >
                  {stopping ? "Stopping…" : "Stop"}
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={busy || !version?.code || !message.trim()}
                  className={buttonClass}
                >
                  {sending ? "Sending…" : "Send"}
                </button>
              )}
            </div>
            <RunCost payment={payment} action="tweak" maxQuality={maxQuality} />
          </form>
        )}
        {error && (
          <p role="alert" className="text-sm text-red-300">
            {error}
          </p>
        )}
      </section>

      <section
        aria-label={`Version ${selected}`}
        className="order-1 min-w-0 lg:order-2"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div role="group" aria-label="View" className="flex gap-1">
            <button
              type="button"
              aria-pressed={tab === "preview"}
              onClick={() => setTab("preview")}
              className={tabClass(tab === "preview")}
            >
              Preview
            </button>
            <button
              type="button"
              aria-pressed={tab === "code"}
              onClick={() => setTab("code")}
              className={tabClass(tab === "code")}
            >
              Code
            </button>
          </div>
          {tab === "preview" ? (
            <div role="group" aria-label="Preview size" className="flex gap-1">
              <button
                type="button"
                aria-pressed={width === "desktop"}
                onClick={() => setWidth("desktop")}
                className={tabClass(width === "desktop")}
              >
                Desktop
              </button>
              <button
                type="button"
                aria-pressed={width === "phone"}
                onClick={() => setWidth("phone")}
                className={tabClass(width === "phone")}
              >
                Phone
              </button>
              <button
                type="button"
                disabled={!ready}
                onClick={() => void stage.current?.requestFullscreen?.()}
                className={clsx(
                  tabClass(false),
                  // iPhones can't put a page element in full screen.
                  "hidden disabled:opacity-60 sm:block",
                )}
              >
                Full screen
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={!ready}
              onClick={() => void copyCode()}
              className={clsx(tabClass(false), "disabled:opacity-60")}
            >
              <span aria-live="polite">{copied ? "Copied" : "Copy code"}</span>
            </button>
          )}
        </div>

        <div
          ref={stage}
          className={clsx(
            cardClass,
            "mt-3 h-[34rem] overflow-hidden lg:h-[42rem]",
          )}
        >
          {tab === "code" ? (
            <CodeView code={code} live={streaming} />
          ) : ready ? (
            <PreviewFrame
              key={selected}
              code={code}
              width={width}
              onError={setPreviewError}
            />
          ) : (
            <p className="grid size-full place-items-center p-6 text-center text-slate-400">
              {streaming || version?.status === "queued"
                ? "The preview appears when the code is finished."
                : version?.status === "running"
                  ? "This version is still being written. It appears here when it's finished."
                  : "This version has no code to preview."}
            </p>
          )}
        </div>

        {tab === "preview" && ready && previewError && (
          <div
            role="alert"
            className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-300/40 bg-red-400/10 px-4 py-3 text-sm text-red-200"
          >
            <p className="min-w-0 break-words">
              The preview crashed: {previewError}
            </p>
            {canRun && (
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void send(
                    `The preview crashed with this error. Fix it without changing the design:\n${previewError}`,
                    selected,
                  )
                }
                className={clsx(buttonClass, "shrink-0")}
              >
                Fix this error
              </button>
            )}
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={!ready}
            onClick={() =>
              download(`${fileName(title)}.tsx`, code, "text/plain")
            }
            className={buttonClass}
          >
            Download TSX
          </button>
          <button
            type="button"
            disabled={!ready}
            onClick={() => void downloadHtml()}
            className={buttonClass}
          >
            Download HTML
          </button>
        </div>
      </section>
    </div>
  );
}

/** The server answered, and said no. */
class RefusedError extends Error {}

function VersionNote({
  version,
  liveNote,
}: {
  version: WorkspaceVersion;
  liveNote: string;
}) {
  if (version.status === "failed") {
    return (
      <p className="mt-2 break-words text-sm text-red-300">
        {version.error ?? "This version failed."}
      </p>
    );
  }
  const text = {
    queued: "Starting…",
    running: liveNote || "Working…",
    done: version.reply || "Done.",
    stopped: "Stopped.",
  }[version.status];
  return (
    <p role="status" className="mt-2 break-words text-sm text-slate-400">
      {text}
    </p>
  );
}

/** A PascalCase file name from the title, e.g. "PricingTableWithThreePlans". */
function fileName(title: string) {
  const words = title.match(/[a-z0-9]+/gi)?.slice(0, 5) ?? [];
  const name = words.map((w) => w[0].toUpperCase() + w.slice(1)).join("");
  return /^[A-Z]/.test(name) ? name : `Component${name}`;
}

function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
