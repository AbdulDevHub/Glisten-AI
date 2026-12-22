"use client";

import clsx from "clsx";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type {
  Stripe,
  StripeCardNumberElement,
  StripeCheckoutLoadActionsSuccess,
  StripeElementStyle,
} from "@stripe/stripe-js";
// The plain import would load Stripe's script on every page.
import { loadStripe } from "@stripe/stripe-js/pure";
import { PiLockSimple } from "react-icons/pi";

import BillingButton from "@/components/billing/BillingButton";
import { inputClass, primaryButtonClass } from "@/components/critic/styles";
import { starPath } from "@/components/pricing/geometry";
import { textLinkClass } from "@/components/textLink";
import type { Purchase } from "@/lib/billing/stripe";
import { sendJson } from "@/lib/send-json";

import PayCard, { type CardField, type Progress } from "./PayCard";

export type Order = {
  /** The team that pays; null for the person's own plan. */
  teamId: string | null;
  purchase: Purchase;
  seats: number;
  title: string;
  /** The title once it's paid. */
  thanks: string;
  price: string;
  per: string;
  details: string[];
  /** What the button does, before the amount. */
  action: string;
  terms: string;
};

/** The fields Stripe draws in its own frames. We never see what's typed. */
type StripeField = Exclude<CardField, "name">;
type StripeFieldEvent = {
  empty: boolean;
  complete: boolean;
  error: { message: string } | undefined;
  brand?: string;
};
/** What we use of a Stripe field. */
type FieldHandle = {
  focus: () => void;
  mount: (place: HTMLElement) => void;
  destroy: () => void;
  update: (options: { disabled: boolean }) => void;
  on(type: "change", handler: (event: StripeFieldEvent) => void): unknown;
  on(type: "focus" | "blur", handler: () => void): unknown;
};
type Ready = {
  stripe: Stripe;
  number: StripeCardNumberElement;
  fields: Record<StripeField, FieldHandle>;
  actions: StripeCheckoutLoadActionsSuccess;
  sessionId: string;
  /** What Stripe will charge today, such as "$12.00". */
  total: string;
  currency: string;
};

const BILLING = "/app/settings/billing";
/** Milliseconds to enjoy the card before Billing opens. */
const ENJOY = 2800;

const FIELD_STYLE: StripeElementStyle = {
  base: {
    color: "#ffffff",
    fontFamily: '"DM Sans", system-ui, sans-serif',
    fontSize: "16px",
    "::placeholder": { color: "#94a3b8" },
  },
  invalid: { color: "#fca5a5" },
};

const MISSING: Record<CardField, string> = {
  number: "Enter the full card number.",
  name: "Enter the name on the card.",
  expiry: "Enter the expiry date.",
  cvc: "Enter the security code.",
};
const NO_FORM =
  "The card form couldn’t load. A weak connection or an ad blocker can cause that. Reload the page, or use the “Pay on Stripe’s page” button.";
const NO_ANSWER =
  "We lost the connection while paying, so we can’t tell if it went through. Look in Billing before you pay again.";
const NOT_PAID = "The payment didn’t go through. Try again.";
const EXPIRED = "This checkout has expired. Reload the page to start again.";
const BAD_CARD = "Stripe couldn’t read that card. Check it and try again.";

const EMPTY: Record<StripeField, Progress> = {
  number: "empty",
  expiry: "empty",
  cvc: "empty",
};

/** Our own checkout: the order, a card that fills in, and Stripe's fields. */
export default function Checkout({ order }: { order: Order }) {
  const router = useRouter();
  const { teamId, purchase, seats } = order;

  const [ready, setReady] = useState<Ready | null>(null);
  const [stage, setStage] = useState<"form" | "paying" | "paid" | "unsure">(
    "form",
  );
  /** Why it can't be paid here at all. */
  const [blocked, setBlocked] = useState("");
  const [failure, setFailure] = useState("");
  const [errors, setErrors] = useState<Partial<Record<CardField, string>>>({});

  const [name, setName] = useState("");
  const [postcode, setPostcode] = useState("");
  const [progress, setProgress] = useState(EMPTY);
  const [brand, setBrand] = useState("unknown");
  const [active, setActive] = useState<CardField | null>(null);
  const [known, setKnown] =
    useState<React.ComponentProps<typeof PayCard>["known"]>(null);

  const places = {
    number: useRef<HTMLDivElement>(null),
    expiry: useRef<HTMLDivElement>(null),
    cvc: useRef<HTMLDivElement>(null),
  };
  const { number: numberAt, expiry: expiryAt, cvc: cvcAt } = places;
  const nameInput = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const left = useRef(false);
  /** One checkout per visit, even when React runs the effect twice. */
  const session = useRef<Promise<{ clientSecret: string }> | null>(null);

  useEffect(() => {
    left.current = false;
    return () => {
      left.current = true;
    };
  }, []);

  useEffect(() => {
    let gone = false;
    const mounted: FieldHandle[] = [];

    async function start() {
      const key = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
      const stripe = key
        ? await loadStripe(key, { locale: "en" }).catch(() => null)
        : null;
      if (gone) return;
      if (!stripe) return setBlocked(NO_FORM);

      const { origin, protocol } = window.location;
      const elements = stripe.elements({
        // Stripe only takes fonts over HTTPS, so not on a local copy.
        fonts:
          protocol === "https:"
            ? [
                {
                  family: "DM Sans",
                  src: `url(${origin}/fonts/dm-sans.woff2)`,
                  weight: "400",
                },
              ]
            : [],
      });
      const style = FIELD_STYLE;
      const number = elements.create("cardNumber", { style });
      const fields: Record<StripeField, FieldHandle> = {
        number,
        expiry: elements.create("cardExpiry", { style }),
        cvc: elements.create("cardCvc", { style }),
      };
      const spots = { number: numberAt, expiry: expiryAt, cvc: cvcAt };
      for (const id of ["number", "expiry", "cvc"] as const) {
        const field = fields[id];
        field.on("change", ({ empty, complete, error, brand }) => {
          setProgress((all) => ({
            ...all,
            [id]: complete ? "done" : empty ? "empty" : "typing",
          }));
          setErrors((all) => ({ ...all, [id]: error?.message }));
          if (brand) setBrand(brand);
        });
        field.on("focus", () => setActive(id));
        field.on("blur", () =>
          setActive((current) => (current === id ? null : current)),
        );
        if (spots[id].current) field.mount(spots[id].current);
        mounted.push(field);
      }

      try {
        session.current ??= sendJson<{ clientSecret: string }>(
          "/api/billing/checkout",
          "POST",
          { teamId, purchase, seats },
        );
        const { clientSecret } = await session.current;
        if (gone) return;
        const checkout = stripe.initCheckoutElementsSdk({ clientSecret });
        const loaded = await checkout.loadActions();
        if (gone) return;
        if (loaded.type === "error") return setBlocked(loaded.error.message);
        const { id, total, currency } = loaded.actions.getSession();
        setReady({
          stripe,
          number,
          fields,
          actions: loaded.actions,
          sessionId: id,
          total: total.total.amount,
          currency: currency.toUpperCase(),
        });
      } catch (error) {
        if (!gone) setBlocked(error instanceof Error ? error.message : NO_FORM);
      }
    }

    void start();
    return () => {
      gone = true;
      mounted.forEach((field) => field.destroy());
    };
  }, [teamId, purchase, seats, numberAt, expiryAt, cvcAt]);

  const doneUrl = `${BILLING}?session=${ready?.sessionId}`;
  useEffect(() => {
    if (stage !== "paid") return;
    heading.current?.focus();
    const timer = setTimeout(() => router.push(doneUrl), ENJOY);
    return () => clearTimeout(timer);
  }, [stage, doneUrl, router]);

  function focus(field: CardField) {
    if (stage !== "form") return;
    if (field === "name") nameInput.current?.focus();
    else ready?.fields[field].focus();
  }

  function fail(message: string) {
    setFailure(message);
    setKnown(null);
    setStage("form");
    Object.values(ready!.fields).forEach((f) => f.update({ disabled: false }));
    card.current?.animate(
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? []
        : [0, -9, 8, -5, 3, 0].map((x) => ({
            transform: `translateX(${x}px)`,
          })),
      { duration: 420, easing: "ease-out" },
    );
  }

  function succeed(sessionId: string) {
    // They may have left the page while the payment went through.
    if (left.current) router.push(`${BILLING}?session=${sessionId}`);
    else setStage("paid");
  }

  /**
   * Stripe reports a bank that says no the same way as a lost answer, so ask
   * whether it was paid before letting anybody pay again.
   */
  async function findOut(sessionId: string, message: string) {
    try {
      const { status } = await sendJson<{ status: string }>(
        "/api/billing/checkout",
        "PATCH",
        { teamId, sessionId },
      );
      if (status === "complete") succeed(sessionId);
      else if (status === "open") fail(message);
      else {
        fail("");
        setReady(null);
        setBlocked(EXPIRED);
      }
    } catch {
      setStage("unsure");
    }
  }

  async function pay(event: React.FormEvent) {
    event.preventDefault();
    if (!ready || stage !== "form") return;
    const { stripe, number, fields, actions, sessionId } = ready;

    const missing = (["number", "name", "expiry", "cvc"] as const).filter(
      (id) => (id === "name" ? !name.trim() : progress[id] !== "done"),
    );
    if (missing.length > 0) {
      setErrors((all) => ({
        ...all,
        ...Object.fromEntries(
          missing.map((id) => [id, all[id] || MISSING[id]]),
        ),
      }));
      focus(missing[0]);
      return;
    }

    setFailure("");
    setStage("paying");
    setActive(null);
    Object.values(fields).forEach((field) => field.update({ disabled: true }));
    try {
      const made = await stripe.createPaymentMethod({
        type: "card",
        card: number,
        billing_details: {
          name: name.trim(),
          ...(postcode.trim() && {
            address: { postal_code: postcode.trim() },
          }),
        },
      });
      if (made.error) return fail(made.error.message ?? BAD_CARD);
      const { id, card: details } = made.paymentMethod;
      if (details) {
        const month = String(details.exp_month).padStart(2, "0");
        setKnown({
          last4: details.last4,
          expiry: `${month}/${String(details.exp_year).slice(-2)}`,
        });
      }
      const result = await actions.confirm({
        paymentMethod: id,
        redirect: "if_required",
      });
      if (result.type === "success") succeed(sessionId);
      else if (result.error.code === "paymentFailed") {
        fail(result.error.message);
      } else await findOut(sessionId, result.error.message);
    } catch (error) {
      console.error("[checkout]", error);
      await findOut(sessionId, NOT_PAID);
    }
  }

  const paid = stage === "paid";
  const unsure = stage === "unsure";
  /** Nothing can be changed or paid while a payment is on its way. */
  const paying = stage === "paying" || unsure;

  return (
    <div
      className={clsx(
        "grid flex-1 content-center gap-x-16 gap-y-10 py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,29rem)] lg:py-8",
        paid ? "items-center" : "lg:grid-rows-[auto_1fr]",
      )}
    >
      <div className={clsx(!paid && "lg:pt-10")}>
        <h1
          ref={heading}
          tabIndex={-1}
          className="text-balance text-5xl font-medium leading-[1.02] tracking-[-0.035em] outline-none [overflow-wrap:anywhere] md:text-7xl"
        >
          {paid ? order.thanks : order.title}
        </h1>
        {paid ? (
          <p role="status" className="mt-6 text-pretty text-xl text-slate-200">
            Payment received. Opening Billing for you.{" "}
            <Link href={doneUrl} className={textLinkClass}>
              Go now
            </Link>
          </p>
        ) : (
          <p className="mt-6 text-xl text-slate-200">
            <span className="text-4xl font-medium tracking-[-0.03em] text-[#ffd057]">
              {order.price}
            </span>{" "}
            {order.per}
          </p>
        )}
      </div>

      <div
        className={clsx(
          "lg:col-start-2 lg:row-start-1",
          !paid && "lg:row-span-2",
        )}
      >
        <div
          ref={card}
          className={clsx(
            "relative z-10 mx-auto",
            paid
              ? "w-full max-w-[29rem]"
              : "-mb-[7.5rem] w-[88%] max-w-[23rem]",
          )}
        >
          <PayCard
            progress={progress}
            name={name}
            brand={brand}
            active={active}
            known={known}
            paid={paid}
            onPick={focus}
          />
        </div>

        {/* Kept in the page once it's paid, since Stripe's fields live in it. */}
        <form
          noValidate
          hidden={paid}
          onSubmit={(event) => void pay(event)}
          aria-label="Card details"
          className="rounded-[2rem] border border-blue-100/15 bg-[#0b0e22] p-5 pt-[9.5rem] sm:p-8 sm:pt-[9.5rem]"
        >
          <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3">
            <Field id="card-number" label="Card Number" error={errors.number}>
              <div
                id="card-number"
                ref={numberAt}
                className={stripeFieldClass(active === "number")}
              />
            </Field>
            <Field id="card-name" label="Name on Card" error={errors.name}>
              <input
                ref={nameInput}
                id="card-name"
                autoComplete="cc-name"
                value={name}
                readOnly={paying}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? "card-name-error" : undefined}
                onChange={(event) => {
                  setName(event.target.value);
                  setErrors((all) => ({ ...all, name: undefined }));
                }}
                onFocus={() => setActive("name")}
                onBlur={() => setActive(null)}
                className={clsx(inputClass, "min-h-12")}
              />
            </Field>
            <Field
              className="col-span-1"
              id="card-expiry"
              label="Expires"
              error={errors.expiry}
            >
              <div
                id="card-expiry"
                ref={expiryAt}
                className={stripeFieldClass(active === "expiry")}
              />
            </Field>
            <Field
              className="col-span-1"
              id="card-cvc"
              label="Security Code"
              error={errors.cvc}
            >
              <div
                id="card-cvc"
                ref={cvcAt}
                className={stripeFieldClass(active === "cvc")}
              />
            </Field>
            <Field
              id="card-postcode"
              label="Postal Code"
              className="col-span-2 sm:col-span-1"
            >
              <input
                id="card-postcode"
                autoComplete="postal-code"
                value={postcode}
                maxLength={16}
                readOnly={paying}
                placeholder="Optional"
                onChange={(event) => setPostcode(event.target.value)}
                className={clsx(inputClass, "min-h-12")}
              />
            </Field>
          </div>

          <div className="mt-6 flex items-baseline justify-between border-t border-slate-100/10 pt-5 text-lg">
            <span className="text-slate-200">Due Today</span>
            <span className="text-slate-300">
              <span className="text-2xl font-medium tabular-nums text-white">
                {ready?.total ?? "…"}
              </span>{" "}
              {ready?.currency}
            </span>
          </div>

          {(blocked || failure || unsure) && (
            <p
              role="alert"
              className="mt-4 text-pretty rounded-2xl border border-red-300/30 bg-red-950/50 px-4 py-3 text-red-200"
            >
              {unsure ? NO_ANSWER : blocked || failure}{" "}
              {unsure && (
                <Link href={doneUrl} className={textLinkClass}>
                  Open Billing
                </Link>
              )}
            </p>
          )}

          <button
            type="submit"
            disabled={!ready || paying}
            className={clsx(primaryButtonClass, "mt-5 min-h-14 w-full text-lg")}
          >
            <PiLockSimple aria-hidden />
            {paying
              ? unsure
                ? "Check Billing first"
                : "Paying…"
              : ready
                ? `${order.action} for ${ready.total}`
                : blocked
                  ? "Can’t pay here"
                  : "Getting ready…"}
          </button>
          <p className="mt-4 text-pretty text-sm text-slate-300">
            {order.terms} By paying you agree to the{" "}
            <Link href="/terms" className={textLinkClass}>
              Terms
            </Link>{" "}
            and{" "}
            <Link href="/refunds" className={textLinkClass}>
              Refund Policy
            </Link>
            .
          </p>
        </form>
      </div>

      <div hidden={paid} inert={paying} className="lg:row-start-2">
        <ul className="grid gap-3 text-lg text-slate-200">
          {order.details.map((detail) => (
            <li key={detail} className="flex gap-3">
              <svg
                aria-hidden
                viewBox="-8 -8 16 16"
                className="mt-1.5 size-4 shrink-0 fill-[#ffd057]"
              >
                <path d={starPath(8)} />
              </svg>
              <span className="text-pretty">{detail}</span>
            </li>
          ))}
        </ul>
        <div className="mt-10 max-w-md border-t border-slate-100/10 pt-6">
          <p className="mb-4 text-pretty text-slate-300">
            Stripe handles the payment, and your card details never reach our
            servers. You can also pay on Stripe&rsquo;s own page.
          </p>
          <BillingButton teamId={teamId} purchase={purchase} seats={seats}>
            Pay on Stripe&rsquo;s page
          </BillingButton>
        </div>
      </div>
    </div>
  );
}

/** Stripe's fields sit in ours, so they look like the inputs around them. */
const stripeFieldClass = (focused: boolean) =>
  clsx(
    "mt-2 min-h-12 rounded-lg border bg-slate-900/60 px-3 py-3",
    focused
      ? "border-yellow-200/60 ring-2 ring-yellow-300/40"
      : "border-slate-100/20",
  );

function Field({
  id,
  label,
  error,
  className = "col-span-full",
  children,
}: {
  id: string;
  label: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={clsx("min-w-0", className)}>
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      {children}
      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-1.5 text-sm text-red-300"
        >
          {error}
        </p>
      )}
    </div>
  );
}
