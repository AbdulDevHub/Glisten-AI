"use client";

import { useState } from "react";

import { buttonClass } from "@/components/critic/styles";
import { sendJson } from "@/lib/send-json";

/** Opens a page Stripe hosts: a checkout, or the billing portal. */
export default function BillingButton({
  purchase,
  children,
}: {
  /** What to buy; leave it out to manage billing. */
  purchase?: "pro" | "topup";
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
        { purchase },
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
        className={buttonClass}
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
