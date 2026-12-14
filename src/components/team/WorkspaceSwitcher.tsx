"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";

import { sendJson } from "@/lib/send-json";

/**
 * The nearest page that every workspace has. An open project or critique
 * belongs to one workspace, so its section's list is shown instead.
 */
function sharedPath(pathname: string) {
  const parts = pathname.split("/");
  if (parts[2] === "invite") return "/app";
  return parts.slice(0, parts[2] === "settings" ? 4 : 3).join("/");
}

/** Switches between the personal workspace and the person's teams. */
export default function WorkspaceSwitcher({
  teams,
  teamId,
}: {
  teams: { id: string; name: string }[];
  /** The team that's open; null for the personal workspace. */
  teamId: string | null;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [busy, setBusy] = useState(false);

  async function open(next: string) {
    setBusy(true);
    try {
      await sendJson("/api/team/switch", "POST", { teamId: next || null });
      router.push(sharedPath(pathname));
      router.refresh();
    } catch {
      // Not in that team any more: the refreshed list leaves it out.
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <label className="block min-w-0">
      <span className="sr-only">Workspace</span>
      <select
        value={teamId ?? ""}
        disabled={busy}
        onChange={(event) => void open(event.target.value)}
        className="block min-h-11 w-full truncate rounded-lg border border-slate-100/20 bg-slate-900/60 px-3 py-2 text-sm text-white focus:border-yellow-200/60 focus:outline-none focus:ring-2 focus:ring-yellow-300/40 disabled:opacity-60 sm:w-48"
      >
        <option value="">Personal</option>
        {teams.map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
