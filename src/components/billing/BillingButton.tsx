"use client";

import { useState } from "react";

import { buttonClass, primaryButtonClass } from "@/components/critic/styles";
import { sendJson } from "@/lib/send-json";

/** Opens a page Stripe hosts: a checkout, or the billing portal. */
export default function BillingButton({
  teamId,
  purchase,
  seats,
  primary = false,
  children,
}: {
  /** The team that pays; null for the person's own plan. */
  teamId: string | null;
  /** What to buy; leave it out to manage billing. */
  purchase?: "plan" | "topup";
  /** For a team's plan. */
  seats?: number;
  /** The one main action on the page. */
  primary?: boolean;
  children: React.ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function open() {
    setBusy(true);
    setError("");
    try {
      const { url } = await sendJson<{ url: string }>(
        purchase ? "/api/billing/checkout" : "/api/billing/portal",
        "POST",
        { teamId, purchase, seats },
      );
      window.location.assign(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setBusy(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        disabled={busy}
        onClick={() => void open()}
        className={primary ? primaryButtonClass : buttonClass}
      >
        {busy ? "Opening Stripe…" : children}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
