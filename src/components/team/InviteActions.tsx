"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { buttonClass } from "@/components/critic/styles";
import { sendJson } from "@/lib/send-json";

/** Accept and Decline for an invite. */
export default function InviteActions({
  invitationId,
}: {
  invitationId: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function respond(accept: boolean) {
    setBusy(true);
    setError("");
    try {
      await sendJson("/api/team/respond", "POST", { invitationId, accept });
      router.push("/app");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setBusy(false);
    }
  }

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          disabled={busy}
          onClick={() => void respond(true)}
          className={buttonClass}
        >
          Accept
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void respond(false)}
          className="min-h-11 text-sm text-blue-200 underline outline-none ring-yellow-300 hover:text-yellow-300 focus-visible:ring-2 disabled:opacity-60"
        >
          Decline
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
