"use client";

import { useState } from "react";
import clsx from "clsx";

const linkClass =
  "min-h-11 rounded text-sm font-medium outline-none ring-yellow-300 focus-visible:ring-2 disabled:opacity-60";

/** A text button that asks once more before doing something hard to undo. */
export default function ConfirmButton({
  label,
  question,
  confirm,
  disabled,
  onConfirm,
}: {
  label: string;
  question: string;
  confirm: string;
  disabled?: boolean;
  onConfirm: () => void;
}) {
  const [asking, setAsking] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  if (!asking) {
    return (
      <button
        type="button"
        // Back to where the keyboard was before the question.
        autoFocus={cancelled}
        disabled={disabled}
        onClick={() => setAsking(true)}
        className={clsx(linkClass, "text-blue-200 hover:text-yellow-300")}
      >
        {label}
      </button>
    );
  }
  return (
    <span className="flex flex-wrap items-center gap-x-4">
      <span className="text-sm text-slate-300">{question}</span>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          setAsking(false);
          onConfirm();
        }}
        className={clsx(linkClass, "text-red-300 hover:text-red-200")}
      >
        {confirm}
      </button>
      <button
        type="button"
        // Not on "yes", so pressing Enter twice can't confirm by accident.
        autoFocus
        onClick={() => {
          setCancelled(true);
          setAsking(false);
        }}
        className={clsx(linkClass, "text-blue-200 hover:text-yellow-300")}
      >
        Cancel
      </button>
    </span>
  );
}
