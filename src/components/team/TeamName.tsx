"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  buttonClass,
  inputClass,
  primaryButtonClass,
} from "@/components/critic/styles";
import { sendJson } from "@/lib/send-json";

/** Creates a team, or renames the one that's passed in. */
export default function TeamName({
  team,
}: {
  team?: { id: string; name: string };
}) {
  const router = useRouter();
  const [name, setName] = useState(team?.name ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const unchanged = name.trim() === (team?.name ?? "");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (team) {
        await sendJson("/api/team", "PATCH", { teamId: team.id, name });
      } else {
        await sendJson("/api/team", "POST", { name });
        // Nobody can be invited until the team has seats.
        router.push("/app/settings/billing");
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-7 max-w-lg">
      <div className="flex flex-wrap items-end gap-3">
        <label className="block min-w-0 grow">
          <span className="font-medium">Team name</span>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={60}
            required
            placeholder="Acme Design"
            className={inputClass}
          />
        </label>
        <button
          type="submit"
          disabled={busy || unchanged}
          className={team ? buttonClass : primaryButtonClass}
        >
          {team ? "Rename" : busy ? "Creating…" : "Create team"}
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-300">
          {error}
        </p>
      )}
    </form>
  );
}
