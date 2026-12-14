"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import ConfirmButton from "@/components/app/ConfirmButton";
import { sendJson } from "@/lib/send-json";

const questions = {
  critique: "Delete this critique and its images? You can't undo this.",
  generation: "Delete this and all its versions? You can't undo this.",
  project: "Delete this project and everything in it? You can't undo this.",
} as const;

/** Deletes a critique, generation or project, then opens `next`. */
export default function DeleteWork({
  kind,
  id,
  next,
}: {
  kind: keyof typeof questions;
  id: string;
  next: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    setBusy(true);
    setError("");
    try {
      await sendJson("/api/work", "DELETE", { kind, id });
      router.replace(next);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setBusy(false);
    }
  }

  return (
    <div className="mt-10">
      <ConfirmButton
        label={busy ? "Deleting…" : `Delete ${kind}`}
        question={questions[kind]}
        confirm="Yes, delete"
        disabled={busy}
        onConfirm={() => void remove()}
      />
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
