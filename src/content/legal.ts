/** Legal pages; each body lives in src/content/legal/<slug>.mdx. */
export type LegalPage = {
  slug: "terms" | "privacy" | "refunds";
  title: string;
  description: string;
  /** ISO date (YYYY-MM-DD) of the last change. Update it with every edit. */
  updated: string;
  /** The main points in plain words. Must match what the full text says. */
  inShort: string[];
};

export const legalPages: Record<LegalPage["slug"], LegalPage> = {
  terms: {
    slug: "terms",
    title: "Terms of Service",
    description: "The terms for using Glisten AI.",
    updated: "2026-12-21",
    inShort: [
      "What you upload and what Glisten generates for you stay yours. Work in a team’s project is shared with that team and stays with it.",
      "AI can be wrong, so check its suggestions and code before you rely on them.",
      "Plans are billed monthly, and you can cancel at any time.",
      "Only review pages and images you have the right to use.",
    ],
  },
  privacy: {
    slug: "privacy",
    title: "Privacy Policy",
    description:
      "What data Glisten AI collects, why, and who it's shared with.",
    updated: "2026-12-21",
    inShort: [
      "We don’t sell your data or use it for advertising.",
      "While Glisten is in testing, some AI runs use Google’s Gemini, which may use what’s sent to it to improve its products. The same goes for your own Gemini key on Google’s free tier.",
      "Card details go to Stripe and never reach our servers.",
      "Delete your account in settings, and your content and keys are removed within 30 days. Billing records stay for as long as the law requires.",
    ],
  },
  refunds: {
    slug: "refunds",
    title: "Refund Policy",
    description: "How refunds work for Glisten AI plans, credits and top-ups.",
    updated: "2026-12-21",
    inShort: [
      "If a run fails, its credits come back on their own. If you stop one yourself, they come back only if no code had appeared.",
      "New to Pro or Team? Ask within 14 days for a full refund, if you’ve used fewer than 20 credits.",
      "Unused top-up credits can be refunded within 14 days.",
      "Cancel at any time and keep your plan until the end of the period you paid for.",
    ],
  },
};
