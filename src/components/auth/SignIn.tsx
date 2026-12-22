"use client";

import clsx from "clsx";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FaGithub, FaGoogle } from "react-icons/fa";

import { textLinkClass } from "@/components/textLink";
import { authClient } from "@/lib/auth-client";
import type { SocialProvider } from "@/lib/auth-providers";

import Observatory, { type ObservatoryStage } from "./Observatory";

const outlineButtonClass =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-blue-100/20 bg-[#0c0e20] px-5 text-lg text-blue-200 outline-none ring-yellow-300 transition-colors hover:border-yellow-200/40 hover:text-yellow-300 focus-visible:ring-2";

const mainButtonClass =
  "inline-flex min-h-14 items-center justify-center gap-3 rounded-full bg-blue-50 px-6 text-lg font-medium text-slate-950 outline-none ring-yellow-300 ring-offset-2 ring-offset-[#070815] transition-colors hover:bg-[#ffd057] focus-visible:ring-2";

const providerIcons: Record<SocialProvider, React.ReactNode> = {
  github: <FaGithub aria-hidden />,
  google: <FaGoogle aria-hidden />,
};

/** Better Auth sends these codes back in ?error= when signing in fails. */
const failures = new Map(
  Object.entries({
    access_denied: "Sign-in was cancelled, so nothing changed.",
    email_not_found:
      "That account doesn’t share an email address with us. Add one there, or use another account.",
    account_not_linked:
      "That email address already has a Glisten account. Sign in the way you did before.",
    INVALID_TOKEN: "That sign-in link is invalid. Request a new one below.",
    EXPIRED_TOKEN: "That sign-in link has expired. Request a new one below.",
  }),
);

const FAILED = "Sign-in failed. Please try again.";
const NOT_SENT = "We couldn’t send the link. Please try again.";

/** Milliseconds: the search before the result, then a moment to enjoy it. */
const SEARCH = 500;
const ENJOY = 1800;

/** How many stars light up when a button is pointed at. */
const HINT_STARS = 26;

type Props = {
  next: string;
  providers: { id: SocialProvider; label: string }[];
  /** Whether to offer a sign-in link by email. */
  byEmail: boolean;
  /** Just signed in: their first name, which can be empty. */
  welcome?: string;
  /** Why signing in failed, as a code. */
  failure?: string;
};

/** The sign-in form, and the observatory that follows it. */
export default function SignIn({
  next,
  providers,
  byEmail,
  welcome,
  failure,
}: Props) {
  const router = useRouter();
  const signedIn = welcome !== undefined;
  const errorCallbackURL = `/sign-in?next=${encodeURIComponent(next)}`;
  const callbackURL = `${errorCallbackURL}&done=1`;

  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState(
    failure ? (failures.get(failure) ?? FAILED) : "",
  );
  /** The provider whose page is opening. */
  const [leaving, setLeaving] = useState<SocialProvider | null>(null);
  const [hinted, setHinted] = useState(false);
  /** How it ended, which the picture shows until they do something else. */
  const [ending, setEnding] = useState<ObservatoryStage | null>(
    signedIn || failure ? "searching" : null,
  );
  const heading = useRef<HTMLHeadingElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const wasSent = useRef(false);

  // The form and the message replace each other, so take the focus along.
  useEffect(() => {
    if (status === "sent") heading.current?.focus();
    else if (status === "idle" && wasSent.current) input.current?.focus();
    wasSent.current = status === "sent";
  }, [status]);

  // Back from signing in: show how it went, then open the app.
  useEffect(() => {
    if (!signedIn && !failure) return;
    if (failure) {
      // So that a reload doesn't tell them again.
      window.history.replaceState(null, "", errorCallbackURL);
    } else {
      router.prefetch(next);
      heading.current?.focus();
    }
    const timers = [
      setTimeout(() => setEnding(signedIn ? "welcome" : "lost"), SEARCH),
    ];
    if (signedIn) {
      timers.push(setTimeout(() => router.replace(next), SEARCH + ENJOY));
    }
    return () => timers.forEach(clearTimeout);
  }, [signedIn, failure, next, errorCallbackURL, router]);

  // Going back from the provider's page can bring this one back as it was.
  useEffect(() => {
    const reset = () => setLeaving(null);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  function fail(message: string) {
    setError(message);
    setEnding("lost");
  }

  function hint(on: boolean) {
    setHinted(on);
    if (on) setEnding(null);
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setEnding(null);
    setStatus("sending");
    try {
      const { error } = await authClient.signIn.magicLink({
        email: email.trim(),
        callbackURL,
        errorCallbackURL,
      });
      if (!error) return setStatus("sent");
      fail(error.message || NOT_SENT);
    } catch {
      fail(NOT_SENT);
    }
    setStatus("idle");
  }

  async function onSocial(provider: SocialProvider) {
    setError("");
    setEnding(null);
    setLeaving(provider);
    try {
      const { error } = await authClient.signIn.social({
        provider,
        callbackURL,
        errorCallbackURL,
      });
      // It worked: the provider's page is opening.
      if (!error) return;
      fail(error.message || FAILED);
    } catch {
      fail(FAILED);
    }
    setLeaving(null);
  }

  const busy = status === "sending" || leaving !== null;
  const ready = hinted || /^\S+@\S+\.\S+$/.test(email.trim());
  const stage: ObservatoryStage =
    ending ??
    (status === "sent"
      ? "found"
      : busy
        ? "searching"
        : ready
          ? "open"
          : "closed");

  return (
    <div className="flex flex-1 flex-col lg:grid lg:grid-cols-2 lg:gap-10">
      <div className="relative z-10 mx-auto w-full max-w-md py-10 lg:mx-0 lg:self-center lg:pb-36">
        {signedIn ? (
          <>
            <h1
              ref={heading}
              tabIndex={-1}
              aria-describedby="signed-in"
              className="text-balance text-5xl font-medium outline-none [overflow-wrap:anywhere] md:text-6xl"
            >
              {welcome ? `You’re In, ${welcome}` : "You’re In"}
            </h1>
            <p
              id="signed-in"
              className="mt-5 text-pretty text-lg text-slate-300"
            >
              Opening Glisten for you.{" "}
              <Link href={next} replace className={textLinkClass}>
                Go now
              </Link>
            </p>
          </>
        ) : status === "sent" ? (
          <>
            <h1
              ref={heading}
              tabIndex={-1}
              aria-describedby="link-sent"
              className="text-balance text-5xl font-medium outline-none md:text-6xl"
            >
              Check Your Inbox
            </h1>
            <p
              id="link-sent"
              className="mt-5 text-pretty text-lg text-slate-300"
            >
              We sent a sign-in link to{" "}
              <span className="font-medium text-yellow-200 [overflow-wrap:anywhere]">
                {email.trim()}
              </span>
              . It works for the next 10 minutes.
            </p>
            <p className="mt-3 text-pretty text-lg text-slate-300">
              Can&rsquo;t see it? Look in your spam folder too.
            </p>
            <button
              type="button"
              onClick={() => setStatus("idle")}
              className={clsx(outlineButtonClass, "mt-8")}
            >
              Use a different email
            </button>
          </>
        ) : (
          <>
            <h1 className="text-balance text-5xl font-medium md:text-6xl">
              Sign In to Glisten
            </h1>
            <p className="mt-5 text-pretty text-lg text-slate-300">
              {byEmail
                ? "We’ll email you a link, so there’s no password to remember. New here? The same link creates your account."
                : "Use an account you already have, so there’s no new password to remember. New here? This creates your Glisten account too."}
            </p>

            {error && (
              <p
                role="alert"
                className="mt-6 rounded-2xl border border-red-300/30 bg-red-950/50 px-4 py-3 text-red-200"
              >
                {error}
              </p>
            )}

            {byEmail && (
              <form onSubmit={onSubmit} className="mt-8 grid gap-4">
                <label className="block text-lg text-slate-200">
                  Email
                  <input
                    ref={input}
                    type="email"
                    name="email"
                    required
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    readOnly={status === "sending"}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setEnding(null);
                    }}
                    className="mt-2 block min-h-14 w-full rounded-2xl border border-slate-100/30 bg-[#0c0e20] px-4 text-lg text-white caret-yellow-300 transition-colors placeholder:text-slate-400 focus:border-yellow-200/60 focus:outline-none focus:ring-2 focus:ring-yellow-300/40"
                  />
                </label>
                <button
                  type="submit"
                  disabled={busy}
                  className="min-h-14 rounded-full bg-[#ffd057] px-6 text-lg font-medium text-slate-950 outline-none ring-yellow-300 ring-offset-2 ring-offset-[#070815] transition-colors hover:bg-yellow-200 focus-visible:ring-2 disabled:opacity-60"
                >
                  {status === "sending"
                    ? "Sending…"
                    : "Email me a sign-in link"}
                </button>
              </form>
            )}

            {providers.length > 0 && (
              <div
                className={clsx(
                  "grid gap-3",
                  byEmail ? "mt-4" : "mt-8",
                  byEmail && providers.length > 1 && "sm:grid-cols-2",
                )}
              >
                {providers.map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    disabled={busy}
                    onClick={() => onSocial(id)}
                    onPointerEnter={() => hint(true)}
                    onPointerLeave={() => hint(false)}
                    onFocus={() => hint(true)}
                    onBlur={() => hint(false)}
                    className={clsx(
                      byEmail ? outlineButtonClass : mainButtonClass,
                      "disabled:opacity-60",
                    )}
                  >
                    {providerIcons[id]}
                    {leaving === id
                      ? `Opening ${label}…`
                      : `${byEmail ? "Use" : "Continue with"} ${label}`}
                  </button>
                ))}
              </div>
            )}

            <p className="mt-6 text-pretty text-slate-300">
              By continuing you agree to the{" "}
              <Link href="/terms" className={textLinkClass}>
                Terms
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className={textLinkClass}>
                Privacy Policy
              </Link>
              .
            </p>
          </>
        )}
      </div>

      <Observatory
        stage={stage}
        letters={email.trim().length || (hinted || leaving ? HINT_STARS : 0)}
        className="pointer-events-none mx-auto mt-auto w-full max-w-lg lg:max-w-none lg:self-end"
      />
    </div>
  );
}
