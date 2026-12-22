"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";

import SkyPanel from "@/components/app/SkyPanel";
import {
  buttonClass,
  inputClass,
  panelClass,
  quietButtonClass,
  sectionTitleClass,
} from "@/components/critic/styles";
import { starPath } from "@/components/pricing/geometry";
import { textLinkClass } from "@/components/textLink";
import { keyNames, type KeyProvider } from "@/lib/ai/providers";
import type { RunSource } from "@/lib/ai/runner";
import { sendJson } from "@/lib/send-json";

const providers: {
  id: KeyProvider;
  placeholder: string;
  href: string;
  site: string;
  note?: string;
}[] = [
  {
    id: "anthropic",
    placeholder: "sk-ant-…",
    href: "https://platform.claude.com/settings/keys",
    site: "the Claude Console",
  },
  {
    id: "openai",
    placeholder: "sk-…",
    href: "https://platform.openai.com/api-keys",
    site: "the OpenAI dashboard",
  },
  {
    id: "gemini",
    placeholder: "Your Gemini key",
    href: "https://aistudio.google.com/api-keys",
    site: "Google AI Studio",
    note: "On Google’s free tier, Google may use your designs to improve its products. With billing on, it doesn’t.",
  },
];

/** Adds and deletes people's own API keys, and picks what runs use. */
export default function KeySettings({
  team,
  saved,
  runWith,
}: {
  /** The team that's open. Each workspace has its own Run With choice. */
  team?: { id: string; name: string };
  /** Last four characters of each saved key. */
  saved: Partial<Record<KeyProvider, string>>;
  runWith: RunSource;
}) {
  const router = useRouter();
  const [choice, setChoice] = useState<RunSource | null>(null);
  const [error, setError] = useState("");

  async function choose(next: RunSource) {
    setError("");
    setChoice(next);
    try {
      await sendJson("/api/keys", "PATCH", {
        teamId: team?.id,
        runWith: next,
      });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setChoice(null);
    }
  }

  const options: { id: RunSource; label: string; hint: string }[] = [
    {
      id: "credits",
      label: team ? "Team credits" : "Glisten credits",
      hint: team
        ? "The credits everyone in the team shares."
        : "Monthly and top-up credits from your plan.",
    },
    ...providers.map(({ id }) => ({
      id,
      label: `My ${keyNames[id]} key`,
      hint: saved[id]
        ? "No credits used. Your provider bills you."
        : "Add a key below first.",
    })),
  ];
  // A deleted key sends the setting back to credits.
  const current = choice && (choice === "credits" || saved[choice]);
  const selected = current ? choice : runWith;

  return (
    <>
      <SkyPanel className="mt-8 p-6 md:p-8">
        <fieldset>
          <legend className="sr-only">Run with</legend>
          <h2 aria-hidden className={sectionTitleClass}>
            Run With
          </h2>
          {team && (
            <p className="mt-2 break-words text-blue-100/80">
              For your runs in {team.name}. Your keys stay private to you.
            </p>
          )}
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {options.map(({ id, label, hint }) => {
              const missing = id !== "credits" && !saved[id];
              return (
                <label
                  key={id}
                  className={clsx(
                    "relative flex gap-4 rounded-2xl p-4 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-yellow-300 lg:flex-col lg:p-5",
                    selected === id ? "bg-white/15" : "bg-[#0b0f36]/60",
                    missing
                      ? "text-blue-100/70"
                      : "cursor-pointer hover:bg-white/15",
                  )}
                >
                  <input
                    type="radio"
                    name="run-with"
                    checked={selected === id}
                    disabled={missing}
                    onChange={() => void choose(id)}
                    className="peer sr-only"
                  />
                  <svg
                    aria-hidden
                    viewBox="-16 -16 32 32"
                    className="size-8 shrink-0"
                  >
                    <path
                      d={starPath(14)}
                      strokeWidth="1.5"
                      className={clsx(
                        "transition-colors",
                        selected === id
                          ? "fill-[#ffd057] stroke-[#ffd057]"
                          : missing
                            ? "fill-none stroke-blue-100/40 [stroke-dasharray:2_3]"
                            : "fill-none stroke-blue-100",
                      )}
                    />
                  </svg>
                  <span>
                    <span className={clsx("text-lg", !missing && "text-white")}>
                      {label}
                    </span>
                    <span className="mt-1 block text-pretty text-sm text-blue-100/80">
                      {hint}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
          {error && (
            <p role="alert" className="mt-2 text-sm text-red-300">
              {error}
            </p>
          )}
        </fieldset>
      </SkyPanel>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        {providers.map((provider) => (
          <KeyCard
            key={provider.id}
            provider={provider}
            teamId={team?.id}
            lastFour={saved[provider.id]}
            onSaved={() => setChoice(null)}
            onDeleted={() => setChoice(null)}
          />
        ))}
      </div>
    </>
  );
}

function KeyCard({
  provider: { id, placeholder, href, site, note },
  teamId,
  lastFour,
  onSaved,
  onDeleted,
}: {
  provider: (typeof providers)[number];
  teamId?: string;
  lastFour?: string;
  onSaved: () => void;
  onDeleted: () => void;
}) {
  const router = useRouter();
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState<"save" | "delete" | null>(null);
  const [message, setMessage] = useState<{ error?: string; ok?: string }>({});

  async function run(kind: "save" | "delete") {
    setBusy(kind);
    setMessage({});
    try {
      if (kind === "save") {
        const { inUse } = await sendJson<{ inUse: boolean }>(
          "/api/keys",
          "POST",
          { teamId, provider: id, key },
        );
        setKey("");
        if (inUse) onSaved();
        setMessage({
          ok: inUse
            ? "The key works, and your runs now use it."
            : "The key works and is saved.",
        });
      } else {
        await sendJson("/api/keys", "DELETE", { provider: id });
        onDeleted();
        setMessage({ ok: "The key is deleted." });
      }
      router.refresh();
    } catch (err) {
      setMessage({
        error: err instanceof Error ? err.message : "Something went wrong.",
      });
    } finally {
      setBusy(null);
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void run("save");
      }}
      className={panelClass}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <h2 className={sectionTitleClass}>{keyNames[id]}</h2>
        {lastFour && (
          <p className="text-slate-300">
            Saved, ends in <span className="font-mono">{lastFour}</span>
          </p>
        )}
      </div>
      <label className="mt-5 block">
        <span className="font-medium">
          {lastFour ? "Replace the key" : "API key"}
        </span>
        <input
          type="password"
          autoComplete="off"
          spellCheck={false}
          required
          value={key}
          onChange={(e) => setKey(e.target.value)}
          placeholder={placeholder}
          className={inputClass}
        />
      </label>
      <p className="mt-3 text-pretty text-sm leading-relaxed text-slate-300">
        Create one in{" "}
        <a
          href={href}
          target="_blank"
          rel="noreferrer"
          className={textLinkClass}
        >
          {site}
        </a>
        . We check that it works before saving it.
      </p>
      {note && (
        <p className="mt-3 text-pretty text-sm leading-relaxed text-yellow-100/90">
          {note}
        </p>
      )}
      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
        <button type="submit" disabled={busy !== null} className={buttonClass}>
          {busy === "save" ? "Checking…" : "Save key"}
        </button>
        {lastFour && (
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => void run("delete")}
            className={quietButtonClass}
          >
            {busy === "delete" ? "Deleting…" : "Delete key"}
          </button>
        )}
      </div>
      {message.error && (
        <p role="alert" className="mt-3 text-sm text-red-300">
          {message.error}
        </p>
      )}
      {message.ok && (
        <p role="status" className="mt-3 text-sm text-emerald-300">
          {message.ok}
        </p>
      )}
    </form>
  );
}
