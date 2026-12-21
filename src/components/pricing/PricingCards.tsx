"use client";

import { useState } from "react";
import clsx from "clsx";
import Link from "next/link";

import { creditRuns, plans, type Plan } from "@/content/pricing";
import { priceLabel, PRO, seatLabel, TEAM } from "@/lib/billing/costs";

import CardFrame from "./CardFrame";
import CreditScene, { type CreditLayout } from "./CreditScene";
import { starPath } from "./geometry";
import KeyScene, { type Provider } from "./KeyScene";
import TeamScene from "./TeamScene";

/** The three plans, each with a picture that answers to its own control. */
export default function PricingCards({
  creditLayouts,
}: {
  creditLayouts: CreditLayout[];
}) {
  const [byok, pro, team] = plans;
  return (
    <div className="mt-16 grid w-full max-w-lg gap-10 lg:mt-20 lg:w-[min(100vw-3rem,75rem)] lg:max-w-none lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)_minmax(0,1fr)] lg:gap-6">
      <KeyCard plan={byok} />
      <CreditCard plan={pro} layouts={creditLayouts} />
      <TeamCard plan={team} />
    </div>
  );
}

const PROVIDERS: { value: Provider; label: string; biller: string }[] = [
  { value: "claude", label: "Claude", biller: "Anthropic" },
  { value: "openai", label: "OpenAI", biller: "OpenAI" },
];

function KeyCard({ plan }: { plan: Plan }) {
  const [provider, setProvider] = useState<Provider>("claude");
  const biller = PROVIDERS.find(({ value }) => value === provider)?.biller;

  return (
    <Card
      plan={plan}
      scene={<KeyScene provider={provider} />}
      control={
        <Choice
          legend="Your Key"
          name="provider"
          options={PROVIDERS}
          value={provider}
          onChange={setProvider}
        />
      }
      readout={
        <>
          <strong>0 credits</strong> a run. {biller} bills you for usage.
        </>
      }
    />
  );
}

function CreditCard({
  plan,
  layouts,
}: {
  plan: Plan;
  layouts: CreditLayout[];
}) {
  const [picked, setPicked] = useState(creditRuns[0].value);
  const run = creditRuns.find(({ value }) => value === picked) ?? creditRuns[0];

  return (
    <Card
      plan={plan}
      featured
      scene={<CreditScene layouts={layouts} size={run.credits} />}
      control={
        <Choice
          legend={`Spend ${PRO.monthlyCredits} Credits On`}
          name="run"
          options={creditRuns}
          value={picked}
          onChange={setPicked}
        />
      }
      readout={
        <>
          <strong>
            {Math.floor(PRO.monthlyCredits / run.credits)} {run.noun}
          </strong>{" "}
          a month, at {run.credits} {run.credits === 1 ? "credit" : "credits"}{" "}
          each.
        </>
      }
    />
  );
}

function TeamCard({ plan }: { plan: Plan }) {
  const [seats, setSeats] = useState(5);
  const credits = (seats * TEAM.monthlyCredits).toLocaleString("en-US");
  const total = priceLabel({ priceCents: seats * TEAM.priceCents });

  return (
    <Card
      plan={plan}
      scene={<TeamScene seats={seats} />}
      control={
        <label className="block">
          <span className="flex justify-between text-sm text-slate-300">
            Team Size
            <span className="tabular-nums text-white">{seatLabel(seats)}</span>
          </span>
          <input
            type="range"
            aria-label="Team Size"
            min={1}
            max={TEAM.maxSeats}
            value={seats}
            onChange={(event) => setSeats(Number(event.target.value))}
            aria-valuetext={`${seatLabel(seats)}, ${credits} credits for ${total} a month`}
            className="mt-2 block h-[3.375rem] w-full cursor-pointer rounded-full accent-[#ffd057] outline-none ring-yellow-300 [color-scheme:dark] focus-visible:ring-2"
          />
        </label>
      }
      readout={
        <>
          <strong>{credits} shared credits</strong> for {total} a month.
        </>
      }
    />
  );
}

type CardProps = {
  plan: Plan;
  featured?: boolean;
  scene: React.ReactNode;
  control: React.ReactNode;
  readout: React.ReactNode;
};

const SKY = {
  byok: "bg-[radial-gradient(28rem_18rem_at_50%_7rem,rgba(147,197,253,0.12),transparent)]",
  pro: "bg-[radial-gradient(9rem_9rem_at_50%_9.5rem,rgba(147,197,253,0.22),transparent),radial-gradient(28rem_22rem_at_50%_9.5rem,rgba(59,130,246,0.3),transparent)]",
  team: "bg-[radial-gradient(28rem_18rem_at_50%_7rem,rgba(59,130,246,0.22),transparent)]",
};

function Card({ plan, featured, scene, control, readout }: CardProps) {
  return (
    <CardFrame planId={plan.id} index={plans.indexOf(plan)} featured={featured}>
      <div
        aria-hidden
        className={clsx("pointer-events-none absolute inset-0", SKY[plan.id])}
      />
      <div
        className={clsx(
          "relative mx-auto w-full px-6 pt-6",
          featured ? "h-72" : "h-56",
        )}
      >
        {scene}
      </div>

      <div
        className={clsx(
          "relative flex grow flex-col",
          featured ? "p-6 lg:px-7" : "p-6",
        )}
      >
        <div className="flex items-end justify-between gap-4">
          <h2
            id={`plan-${plan.id}`}
            className={clsx("font-medium", featured ? "text-3xl" : "text-2xl")}
          >
            {plan.name}
          </h2>
          <p className="text-right leading-none">
            <span
              className={clsx(
                "block font-medium tabular-nums tracking-tight",
                featured ? "text-5xl" : "text-4xl",
              )}
            >
              {plan.price}
            </span>
            <span className="mt-2 block text-sm text-slate-300">
              {plan.period}
            </span>
          </p>
        </div>
        <p className="mt-3 text-pretty text-slate-300">{plan.summary}</p>

        <div className="mt-5">{control}</div>
        <p
          // The slider already announces its own numbers.
          aria-live={plan.id === "team" ? undefined : "polite"}
          className="mt-3 min-h-12 text-pretty text-slate-300 [&_strong]:font-medium [&_strong]:text-yellow-200"
        >
          {readout}
        </p>

        <Link
          href="/contact?topic=early-access"
          className={clsx(
            "mt-4 flex min-h-12 items-center justify-center rounded-full border px-5 font-medium outline-none ring-yellow-300 ring-offset-2 ring-offset-[#0c0e20] transition-colors focus-visible:ring-2",
            featured
              ? "border-transparent bg-[#ffd057] text-[#070815] hover:bg-yellow-100"
              : "border-blue-100/20 bg-blue-200/10 text-blue-200 hover:border-yellow-200/40 hover:text-yellow-300",
          )}
        >
          Get notified at launch
        </Link>

        <ul className="mt-6 grid gap-2.5 border-t border-slate-100/10 pt-5 text-[0.9375rem] text-slate-300">
          {plan.features.map((feature) => (
            <li key={feature} className="flex gap-3 text-pretty">
              <svg
                viewBox="-8 -8 16 16"
                aria-hidden
                className="mt-1 size-4 shrink-0 fill-[#ffd057]"
              >
                <path d={starPath(8)} />
              </svg>
              {feature}
            </li>
          ))}
        </ul>
      </div>
    </CardFrame>
  );
}

type ChoiceProps<Value extends string> = {
  legend: string;
  name: string;
  options: { value: Value; label: string }[];
  value: Value;
  onChange: (value: Value) => void;
};

/** A row of radio buttons drawn as one switch. */
function Choice<Value extends string>({
  legend,
  name,
  options,
  value,
  onChange,
}: ChoiceProps<Value>) {
  return (
    <fieldset>
      <legend className="text-sm text-slate-300">{legend}</legend>
      <div className="mt-2 flex rounded-full border border-slate-100/15 bg-[#070815]/60 p-1">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-11 grow cursor-pointer items-center justify-center whitespace-nowrap rounded-full px-3 text-sm text-slate-300 ring-yellow-300 transition-colors hover:text-white has-[:checked]:bg-slate-100/15 has-[:checked]:text-white has-[:focus-visible]:ring-2"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
