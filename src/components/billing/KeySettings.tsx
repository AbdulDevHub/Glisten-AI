"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";

import { buttonClass, cardClass, inputClass } from "@/components/critic/styles";
import type { KeyProvider, RunSource } from "@/lib/ai/runner";
import { sendJson } from "@/lib/send-json";

const providers = [
  {
    id: "anthropic",
    name: "Claude",
    placeholder: "sk-ant-…",
    href: "https://platform.claude.com/settings/keys",
    site: "the Claude Console",
  },
  {
    id: "openai",
    name: "OpenAI",
    placeholder: "sk-…",
    href: "https://platform.openai.com/api-keys",
    site: "the OpenAI dashboard",
  },
] as const;

const linkClass =
  "text-blue-200 underline outline-none ring-yellow-300 hover:text-yellow-300 focus-visible:ring-2";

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
    ...providers.map(({ id, name }) => ({
      id,
      label: `My ${name} key`,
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
      <fieldset className={clsx(cardClass, "mt-6 p-5")}>
        <legend className="sr-only">Run with</legend>
        <h2 aria-hidden className="text-xl font-medium">
          Run With
        </h2>
        {team && (
          <p className="mt-1 break-words text-sm text-slate-400">
            For your runs in {team.name}. Your keys stay private to you.
          </p>
        )}
        <div className="mt-3 grid gap-1">
          {options.map(({ id, label, hint }) => {
            const missing = id !== "credits" && !saved[id];
            return (
              <label
                key={id}
                className={clsx(
                  "flex min-h-11 items-start gap-3 rounded-lg py-2",
                  missing && "opacity-60",
                )}
              >
                <input
                  type="radio"
                  name="run-with"
                  checked={selected === id}
                  disabled={missing}
                  onChange={() => void choose(id)}
                  className="mt-1 size-4 accent-yellow-300"
                />
                <span>
                  <span className="text-white">{label}</span>
                  <span className="block text-sm text-slate-400">{hint}</span>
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
    </>
  );
}

function KeyCard({
  provider: { id, name, placeholder, href, site },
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
      className={clsx(cardClass, "mt-6 p-5")}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <h2 className="text-xl font-medium">{name}</h2>
        {lastFour && (
          <p className="text-sm text-slate-300">
            Saved, ends in <span className="font-mono">{lastFour}</span>
          </p>
        )}
      </div>
      <label className="mt-3 block">
        <span className="text-sm text-slate-300">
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
      <p className="mt-2 text-sm text-slate-400">
        Create one in{" "}
        <a href={href} target="_blank" rel="noreferrer" className={linkClass}>
          {site}
        </a>
        . We check that it works before saving it.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <button type="submit" disabled={busy !== null} className={buttonClass}>
          {busy === "save" ? "Checking…" : "Save key"}
        </button>
        {lastFour && (
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => void run("delete")}
            className={clsx(linkClass, "min-h-11 text-sm disabled:opacity-60")}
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
