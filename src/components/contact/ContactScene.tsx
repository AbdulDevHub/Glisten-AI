"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { PiPaperPlaneTiltFill } from "react-icons/pi";

import { textLinkClass } from "@/components/textLink";
import {
  contactLimits,
  contactTopics,
  type ContactTopic,
} from "@/content/contact";

import PaperPlane, { STAR_COUNT } from "./PaperPlane";
import Stamp, { topicIcons } from "./Stamp";

type Status =
  | { state: "idle" }
  | { state: "sending" }
  | { state: "sent" }
  | { state: "error"; message: string };

/** Stars lit by a name, and again by an email. The message lights the rest. */
const STARS_PER_FIELD = 4;
/** A message this long lights the whole plane. */
const FULL_MESSAGE = 60;

/** Fields are written on the letter's own lines, not in boxes. */
const fieldClass =
  "block w-full rounded-t-md border-b-2 bg-transparent px-2 text-lg text-white outline-none transition-colors placeholder:text-slate-400 hover:border-slate-200 focus:border-[#ffd057] focus:bg-yellow-200/[0.07]";

/** A line under every row of the message. They scroll along with the text. */
const RULED = {
  backgroundImage:
    "repeating-linear-gradient(transparent 0 2.4rem, rgba(148,163,184,0.35) 2.4rem 2.5rem)",
  backgroundAttachment: "local",
};

function countStars(form: HTMLFormElement) {
  const data = new FormData(form);
  const text = (name: string) => String(data.get(name) ?? "").trim();
  const email = form.elements.namedItem("email") as HTMLInputElement;
  const rest = STAR_COUNT - 2 * STARS_PER_FIELD;
  const written = Math.min(1, text("message").length / FULL_MESSAGE);
  return (
    (text("name") ? STARS_PER_FIELD : 0) +
    (text("email") && email.validity.valid ? STARS_PER_FIELD : 0) +
    Math.ceil(written * rest)
  );
}

/** Picks the topic from the address, such as `/contact?topic=billing`. */
function TopicFromUrl({ onTopic }: { onTopic: (topic: ContactTopic) => void }) {
  const requested = useSearchParams().get("topic");
  useEffect(() => {
    const topic = contactTopics.find(({ value }) => value === requested);
    if (topic) onTopic(topic.value);
  }, [requested, onTopic]);
  return null;
}

/**
 * The contact form is a letter, beside the paper plane that will carry it.
 * The plane follows what you do, and sending the message lets it fly.
 */
export default function ContactScene() {
  const [status, setStatus] = useState<Status>({ state: "idle" });
  const [topic, setTopic] = useState<ContactTopic>("general");
  const [lit, setLit] = useState(0);
  /** What the plane reacts to: the field in use, keystrokes and problems. */
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const [strokes, setStrokes] = useState(0);
  const [bumps, setBumps] = useState(0);
  const nameInput = useRef<HTMLInputElement>(null);
  const { hint, link, placeholder } =
    contactTopics.find(({ value }) => value === topic) ?? contactTopics[0];
  const sent = status.state === "sent";
  const sending = status.state === "sending";

  function fail(message: string) {
    setStatus({ state: "error", message });
    setBumps((count) => count + 1);
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (sending) return;
    setStatus({ state: "sending" });
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        fail(data.error ?? "Something went wrong. Please try again.");
        return;
      }
      setLit(STAR_COUNT);
      setStatus({ state: "sent" });
    } catch {
      fail("Couldn't reach the server. Check your connection and try again.");
    }
  }

  function writeAnother() {
    // The form is back on the page before the focus moves into it.
    flushSync(() => {
      setLit(0);
      setStatus({ state: "idle" });
    });
    nameInput.current?.focus();
  }

  return (
    <section className="relative isolate overflow-hidden px-4 pb-32 pt-10 md:px-6">
      <Suspense>
        <TopicFromUrl onTopic={setTopic} />
      </Suspense>
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[radial-gradient(45%_60%_at_25%_60%,rgba(37,99,235,0.4),transparent)] [mask-image:linear-gradient(transparent,black_18%,black_75%,transparent)]"
      />
      <div className="mx-auto grid max-w-6xl items-center gap-x-16 gap-y-8 lg:grid-cols-2">
        <div>
          <div className="text-center lg:text-left">
            <h1 className="text-balance text-5xl font-medium md:text-6xl xl:text-[4.1rem] xl:leading-[1.05]">
              Send Us a Message
            </h1>
            <p className="mx-auto mt-5 max-w-md text-pretty text-lg text-slate-300 lg:mx-0">
              Ask a question, report a bug or tell us what you think. We read
              every message and reply by email.
            </p>
          </div>
          <PaperPlane
            lit={lit}
            sent={sent}
            topic={topic}
            target={target}
            strokes={strokes}
            bumps={bumps}
            className="mx-auto mt-6 w-full max-w-60 sm:max-w-sm lg:mx-0 lg:mt-10 lg:max-w-[30rem]"
          />
        </div>

        {/* An airmail letter: a striped edge, a stamp and ruled lines. */}
        <div className="rounded-[1.75rem] bg-[repeating-linear-gradient(-45deg,#ffd057_0_14px,#0c0e20_14px_28px,#5b8def_28px_42px,#0c0e20_42px_56px)] p-2 shadow-[0_40px_120px_-30px_rgba(59,130,246,0.6)]">
          <div className="grid rounded-[1.3rem] bg-[#0c0e20] p-5 sm:p-8 lg:min-h-[44.5rem]">
            {sent ? (
              <div className="grid content-center justify-items-center gap-4 py-10 text-center">
                <Stamp topic={topic} postmarked className="mb-6 w-32" />
                <h2
                  tabIndex={-1}
                  // Move focus here so screen readers announce the result.
                  ref={(el) => el?.focus()}
                  className="text-4xl font-medium outline-none"
                >
                  Your Message Is on Its Way
                </h2>
                <p className="max-w-sm text-pretty text-lg text-slate-300">
                  We&rsquo;ll reply to the email address you gave us.
                </p>
                <button
                  type="button"
                  onClick={writeAnother}
                  className="mt-2 min-h-11 rounded-full border border-blue-100/20 bg-blue-200/10 px-5 text-blue-200 outline-none ring-yellow-300 transition-colors hover:border-yellow-200/40 hover:text-yellow-300 focus-visible:ring-2"
                >
                  Write another
                </button>
              </div>
            ) : (
              <form
                onSubmit={onSubmit}
                onInvalid={() => setBumps((count) => count + 1)}
                onInput={(event) => {
                  setLit(countStars(event.currentTarget));
                  const { name } = event.target as HTMLInputElement;
                  if (name !== "topic") setStrokes((count) => count + 1);
                }}
                onFocus={({ target: field }) =>
                  setTarget(
                    field.matches("input:not([type=radio]), textarea")
                      ? field
                      : null,
                  )
                }
                onBlur={() => setTarget(null)}
                className="grid content-between gap-7"
              >
                <div role="radiogroup" aria-labelledby="contact-topic">
                  <div className="flex justify-between gap-4">
                    <div>
                      <h2
                        id="contact-topic"
                        className="text-3xl font-medium sm:text-4xl"
                      >
                        What&rsquo;s It About?
                      </h2>
                      <p className="mt-3 min-h-[4.5rem] text-pretty text-slate-300">
                        {hint}{" "}
                        {link && (
                          <Link href={link.href} className={textLinkClass}>
                            {link.label}
                          </Link>
                        )}
                      </p>
                    </div>
                    <Stamp
                      topic={topic}
                      className="w-20 shrink-0 rotate-3 self-start sm:w-24"
                    />
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {contactTopics.map(({ value, label }) => {
                      const Icon = topicIcons[value];
                      return (
                        <label key={value} className="group cursor-pointer">
                          <input
                            type="radio"
                            name="topic"
                            value={value}
                            checked={value === topic}
                            onChange={() => setTopic(value)}
                            className="peer sr-only"
                          />
                          <span className="flex h-full min-h-24 flex-col items-center justify-center gap-1.5 rounded-2xl border border-slate-100/20 px-2 py-3 text-center text-slate-300 ring-yellow-300 transition-colors hover:border-slate-100/50 hover:text-white peer-checked:border-yellow-200/60 peer-checked:bg-yellow-200/10 peer-checked:text-yellow-200 peer-focus-visible:ring-2">
                            <Icon
                              aria-hidden
                              className="shrink-0 text-3xl transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:-translate-y-0.5 group-hover:scale-110 motion-reduce:transition-none"
                            />
                            <span className="leading-tight">{label}</span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
                <div className="grid gap-6 sm:grid-cols-2">
                  <label className="block text-slate-300">
                    From
                    <input
                      ref={nameInput}
                      name="name"
                      required
                      maxLength={contactLimits.name}
                      autoComplete="name"
                      placeholder="Your name"
                      className={`${fieldClass} min-h-11 border-slate-400/60`}
                    />
                  </label>
                  <label className="block text-slate-300">
                    Reply to
                    <input
                      name="email"
                      type="email"
                      required
                      maxLength={contactLimits.email}
                      autoComplete="email"
                      placeholder="Your email"
                      className={`${fieldClass} min-h-11 border-slate-400/60`}
                    />
                  </label>
                </div>
                <label className="block text-slate-300">
                  Message
                  <textarea
                    name="message"
                    required
                    rows={4}
                    maxLength={contactLimits.message}
                    placeholder={placeholder}
                    style={RULED}
                    className={`${fieldClass} resize-none border-transparent leading-[2.5rem]`}
                  />
                </label>
                {/* Honeypot for bots; hidden from people and screen readers. */}
                <div aria-hidden className="hidden">
                  <label>
                    Website
                    <input name="website" tabIndex={-1} autoComplete="off" />
                  </label>
                </div>
                {status.state === "error" && (
                  <p role="alert" className="text-red-300">
                    {status.message}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={sending}
                  className="group flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#ffd057] px-6 text-lg font-medium text-slate-950 outline-none ring-yellow-300 ring-offset-2 ring-offset-[#0c0e20] transition-colors hover:bg-yellow-200 focus-visible:ring-2 disabled:opacity-60"
                >
                  {sending ? "Sending…" : "Send message"}
                  <PiPaperPlaneTiltFill
                    aria-hidden
                    className="text-xl transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:-translate-y-1 group-hover:translate-x-1 motion-reduce:transition-none"
                  />
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
