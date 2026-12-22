"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";

import ConfirmButton from "@/components/app/ConfirmButton";
import { cardClass, inputClass } from "@/components/critic/styles";
import { sendJson } from "@/lib/send-json";

/** Shares one of the person's own projects with a team, for good. */
export default function MoveToTeam({
  projectId,
  teams,
}: {
  projectId: string;
  teams: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [teamId, setTeamId] = useState(teams[0].id);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const name = teams.find(({ id }) => id === teamId)?.name ?? "the team";

  async function move() {
    setBusy(true);
    setError("");
    try {
      await sendJson("/api/team/projects", "POST", { projectId, teamId });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={clsx(cardClass, "mt-14 max-w-3xl p-6")}>
      <h2 className="text-2xl font-medium tracking-[-0.02em]">Move to Team</h2>
      <p className="mt-2 text-pretty text-slate-300">
        Everyone in the team can then see this project and add to it. You
        can&apos;t move it back.
      </p>
      {teams.length > 1 && (
        <label className="mt-3 block max-w-xs">
          <span className="font-medium">Team</span>
          <select
            value={teamId}
            onChange={(event) => setTeamId(event.target.value)}
            className={inputClass}
          >
            {teams.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="mt-2">
        <ConfirmButton
          label={`Move to ${name}`}
          question={`Share this project with ${name}?`}
          confirm="Yes, move it"
          disabled={busy}
          onConfirm={() => void move()}
        />
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
