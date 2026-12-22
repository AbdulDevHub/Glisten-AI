import type { Severity } from "@/lib/critic/types";

/** Shared classes for the critic screens, matching the sign-in form. */
export const inputClass =
  "mt-2 block min-h-11 w-full rounded-lg border border-slate-100/20 bg-slate-900/60 px-3 py-2 text-white placeholder:text-slate-400 focus:border-yellow-200/60 focus:outline-none focus:ring-2 focus:ring-yellow-300/40";

export const buttonClass =
  "relative inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-blue-100/20 bg-blue-200/10 px-5 py-2 text-blue-200 outline-none ring-yellow-300 transition-colors hover:border-yellow-200/40 hover:text-yellow-300 focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-60";

/** The one main action on a page. */
export const primaryButtonClass =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#ffd057] px-6 py-2.5 font-medium text-[#0b0d24] outline-none ring-yellow-300 ring-offset-4 ring-offset-[#070815] transition-colors hover:bg-[#ffe08a] focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-60";

/** The title at the top of an app page. */
export const appTitleClass =
  "text-balance break-words text-4xl font-medium tracking-[-0.03em] md:text-6xl";

export const cardClass = "rounded-xl border border-blue-100/15 bg-slate-950/60";

/** A roomier card, for a whole section of a page. */
export const panelClass =
  "rounded-[2rem] border border-blue-100/15 bg-slate-950/60 p-6 md:p-8";

export const sectionTitleClass = "text-2xl font-medium tracking-[-0.02em]";

/** A small action that shouldn't compete with the buttons around it. */
export const quietButtonClass =
  "min-h-11 rounded font-medium text-blue-200 outline-none ring-yellow-300 transition-colors hover:text-yellow-300 focus-visible:ring-2 disabled:opacity-60";

export const severityStyles: Record<
  Severity,
  { label: string; pin: string; badge: string }
> = {
  high: {
    label: "High",
    pin: "bg-red-400 text-slate-950",
    badge: "border-red-300/40 bg-red-400/10 text-red-200",
  },
  medium: {
    label: "Medium",
    pin: "bg-yellow-300 text-slate-950",
    badge: "border-yellow-200/40 bg-yellow-300/10 text-yellow-100",
  },
  low: {
    label: "Low",
    pin: "bg-blue-200 text-slate-950",
    badge: "border-blue-100/40 bg-blue-200/10 text-blue-100",
  },
};

export function scoreTone(score: number) {
  if (score >= 90) return "text-emerald-300";
  if (score >= 70) return "text-blue-200";
  if (score >= 50) return "text-yellow-200";
  return "text-red-300";
}
