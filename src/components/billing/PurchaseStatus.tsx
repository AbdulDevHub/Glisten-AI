"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const CHECK_EVERY_MS = 2000;
const MAX_CHECKS = 15;

/**
 * Shown after checkout. Credits arrive through Stripe's webhook, not this
 * page, so it refreshes until they do.
 */
export default function PurchaseStatus({ arrived }: { arrived: boolean }) {
  const router = useRouter();
  const [checks, setChecks] = useState(0);
  const waiting = !arrived && checks < MAX_CHECKS;

  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => {
      setChecks((count) => count + 1);
      router.refresh();
    }, CHECK_EVERY_MS);
    return () => clearTimeout(timer);
  }, [waiting, checks, router]);

  return (
    <p
      role="status"
      className="mb-4 rounded-2xl border border-emerald-300/30 bg-emerald-400/5 px-4 py-3 text-sm text-emerald-200"
    >
      {arrived
        ? "Payment received. Your credits are ready."
        : waiting
          ? "Thanks! Waiting for Stripe to confirm the payment…"
          : "Stripe hasn't confirmed the payment yet. Some payment methods take longer; your credits appear here once it's through."}
    </p>
  );
}
