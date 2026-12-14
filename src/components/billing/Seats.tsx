"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import BillingButton from "@/components/billing/BillingButton";
import { buttonClass, inputClass } from "@/components/critic/styles";
import { priceLabel, seatLabel, TEAM, toSeats } from "@/lib/billing/costs";
import type { SeatPreview } from "@/lib/billing/seats";
import { sendJson } from "@/lib/send-json";

const monthly = (seats: number) =>
  priceLabel({ priceCents: seats * TEAM.priceCents });

function SeatInput({
  value,
  min = 1,
  onChange,
}: {
  value: string;
  min?: number;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block w-28">
      <span className="text-sm text-slate-300">Seats</span>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={TEAM.maxSeats}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass}
      />
    </label>
  );
}

/** Picks how many seats to subscribe with. The owner takes one. */
export function ChooseSeats({
  teamId,
  used,
}: {
  teamId: string;
  /** Seats already taken, when a team subscribes again. */
  used: number;
}) {
  const [value, setValue] = useState(String(Math.max(used, 2)));
  const seats = toSeats(value);
  return (
    <div className="mt-4">
      <SeatInput value={value} onChange={setValue} />
      <p className="mb-4 mt-2 text-sm text-slate-400">
        {!seats
          ? `Choose from 1 to ${TEAM.maxSeats} seats.`
          : seats < used
            ? `${seatLabel(used)} in use, so nobody can be invited until there's room.`
            : `${monthly(seats)} per month, with ${seats * TEAM.monthlyCredits} credits.`}
      </p>
      {seats && (
        <BillingButton teamId={teamId} purchase="plan" seats={seats}>
          Subscribe with {seatLabel(seats)}
        </BillingButton>
      )}
    </div>
  );
}

/** Adds or removes seats. Shows today's price before anything is charged. */
export function ChangeSeats({
  teamId,
  seats: current,
  renews,
}: {
  teamId: string;
  seats: number;
  /** The renewal date, as shown on the page. */
  renews: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState(String(current));
  const [preview, setPreview] = useState<SeatPreview | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const seats = toSeats(value);
  const changed = seats !== null && seats !== current;
  const free = preview?.dueCents === 0;

  function describe(wanted: number, { dueCents, credits }: SeatPreview) {
    const later = `${monthly(wanted)} per month from ${renews}`;
    if (wanted < current) {
      return `${seatLabel(current - wanted)} fewer from now on, and ${later}. Nothing is refunded, and this month's credits stay.`;
    }
    return credits === 0
      ? `Nothing to pay today: this month is already covered. Then ${later}.`
      : `${priceLabel({ priceCents: dueCents })} today for the rest of this month, which adds ${credits} credits now. Then ${later}.`;
  }

  async function send(method: "POST" | "PATCH") {
    setBusy(true);
    setError("");
    try {
      const body = { teamId, seats, from: current, date: preview?.date };
      if (method === "POST") {
        setPreview(
          await sendJson<SeatPreview>("/api/billing/seats", method, body),
        );
        return;
      }
      const { url } = await sendJson<{ url?: string }>(
        "/api/billing/seats",
        method,
        body,
      );
      setPreview(null);
      // The card was declined or needs approval: Stripe's page handles it.
      if (url) window.location.assign(url);
      else router.refresh();
    } catch (err) {
      setPreview(null);
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-end gap-3">
        <SeatInput
          value={value}
          onChange={(next) => {
            setValue(next);
            setPreview(null);
          }}
        />
        {!preview && (
          <button
            type="button"
            disabled={busy || !changed}
            onClick={() => void send("POST")}
            className={buttonClass}
          >
            {busy ? "Checking…" : "See the price"}
          </button>
        )}
      </div>
      {preview && seats && (
        <div role="status" className="mt-4">
          <p className="text-slate-300">{describe(seats, preview)}</p>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <button
              type="button"
              disabled={busy}
              onClick={() => void send("PATCH")}
              className={buttonClass}
            >
              {busy
                ? "Saving…"
                : seats > current
                  ? `${free ? "Add" : "Pay and add"} ${seatLabel(seats - current)}`
                  : `Remove ${seatLabel(current - seats)}`}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setPreview(null);
                setValue(String(current));
              }}
              className="min-h-11 text-sm text-blue-200 underline outline-none ring-yellow-300 hover:text-yellow-300 focus-visible:ring-2 disabled:opacity-60"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
