"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";

import { buttonClass, cardClass, inputClass } from "@/components/critic/styles";
import { authClient } from "@/lib/auth-client";
import { sendJson } from "@/lib/send-json";

/** Deletes the account, or a team, after its email or name is typed. */
export default function DeleteForm({
  expected,
  teamId,
  children,
}: {
  /** What has to be typed: the account's email or the team's name. */
  expected: string;
  teamId?: string;
  /** What will be deleted. */
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const what = teamId ? "team" : "account";

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (teamId) {
        await sendJson("/api/team", "DELETE", { teamId, name: typed });
        router.replace("/app");
      } else {
        await sendJson("/api/account", "DELETE", { email: typed });
        // The session is already gone; this clears its cookie.
        await authClient.signOut().catch(() => {});
        router.replace("/");
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className={clsx(cardClass, "mt-10 p-5")}>
      <h2 className="text-xl font-medium">
        {teamId ? "Delete Team" : "Delete Account"}
      </h2>
      <div className="mt-2 grid gap-2 text-sm text-slate-300">{children}</div>
      <label className="mt-4 block">
        <span className="break-words text-sm text-slate-300">
          Type <span className="text-white">{expected}</span> to confirm
        </span>
        <input
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          required
          className={inputClass}
        />
      </label>
      <button
        type="submit"
        disabled={busy || typed.trim().toLowerCase() !== expected.toLowerCase()}
        className={clsx(
          buttonClass,
          "mt-4 !border-red-300/40 !text-red-300 hover:!text-red-200",
        )}
      >
        {busy ? "Deleting…" : `Delete ${what} for good`}
      </button>
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-300">
          {error}
        </p>
      )}
    </form>
  );
}
