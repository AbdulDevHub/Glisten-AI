import { images } from "./images";
import type { ImageAsset } from "./types";

export type ChangeKind = "New" | "Better" | "Fixed";

/** The drawing on a release's patch (`components/changelog/Patch.tsx`). */
export type PatchArt =
  "moon" | "comet" | "orbits" | "credits" | "code" | "lens" | "key" | "planet";

export type Release = {
  /** Used in the address: /changelog#slug. */
  slug: string;
  /** ISO date (YYYY-MM-DD). */
  date: string;
  title: string;
  summary: string;
  /** Short enough to run around the patch. */
  patch: { art: PatchArt; label: string };
  changes: { kind: ChangeKind; text: string }[];
  link?: { label: string; href: string };
  image?: ImageAsset;
};

/**
 * Shipped releases, newest first. Only list things that are live, and write
 * for customers: what they can do now, not how it was made.
 */
export const changelog: Release[] = [
  {
    slug: "background-runs",
    date: "2026-12-20",
    title: "Runs That Finish Without You",
    summary: "Start a generation, close the page, and come back to the result.",
    patch: { art: "moon", label: "Background Runs" },
    changes: [
      {
        kind: "New",
        text: "Generator runs carry on when you close the page, reload it or lose your connection.",
      },
      {
        kind: "New",
        text: "Past invoices stay available in your billing settings after a plan ends.",
      },
      {
        kind: "Better",
        text: "Error pages say what happened and show a code you can send us.",
      },
    ],
    link: { label: "Read the generator guide", href: "/docs/generator" },
  },
  {
    slug: "faster-captures",
    date: "2026-12-15",
    title: "Faster Captures, Cleaner Copy",
    summary: "Reviews from a URL start sooner, and you control what you keep.",
    patch: { art: "comet", label: "Faster Captures" },
    changes: [
      {
        kind: "Better",
        text: "Page captures take less time, because animations are skipped.",
      },
      {
        kind: "New",
        text: "Delete a project, or your whole account with everything in it, from inside the app.",
      },
      {
        kind: "Fixed",
        text: "Generated pages no longer add numbers or customer claims you didn’t give.",
      },
      {
        kind: "Fixed",
        text: "Credits come back when you delete a run that hadn’t started.",
      },
    ],
  },
  {
    slug: "team-workspaces",
    date: "2026-12-13",
    title: "Team Workspaces",
    summary:
      "One place for your team’s projects, with a shared pool of credits.",
    patch: { art: "orbits", label: "Team Workspaces" },
    changes: [
      {
        kind: "New",
        text: "Invite teammates by email and work on the same projects.",
      },
      {
        kind: "New",
        text: "Every seat adds 200 credits a month to a pool the whole team draws from.",
      },
      {
        kind: "New",
        text: "Switch between your own workspace and your teams at any time.",
      },
    ],
    link: { label: "Compare the plans", href: "/pricing" },
  },
  {
    slug: "credits-and-keys",
    date: "2026-12-13",
    title: "Credits and Your Own Key",
    summary:
      "Choose a flat monthly plan, or use your own API key on the free plan.",
    patch: { art: "credits", label: "Credits & Keys" },
    changes: [
      {
        kind: "New",
        text: "The Pro plan comes with 200 credits a month, and top-ups when you need more.",
      },
      {
        kind: "New",
        text: "Connect a Claude or OpenAI key and pay your provider directly. Keys are encrypted.",
      },
      {
        kind: "New",
        text: "Choose credits or a key under Run With. Glisten never switches on its own.",
      },
    ],
    link: { label: "Read about your own key", href: "/docs/byok" },
    image: images.bentoKeys,
  },
  {
    slug: "component-generator",
    date: "2026-12-13",
    title: "The Component Generator",
    summary:
      "Describe a page or component and get React and Tailwind code, with a live preview.",
    patch: { art: "code", label: "Generator" },
    changes: [
      {
        kind: "New",
        text: "Start from a prompt, a reference picture or a critique with Fix with AI.",
      },
      {
        kind: "New",
        text: "Ask for changes in chat. Every version is kept, and you can go back to any of them.",
      },
      {
        kind: "New",
        text: "Export a TSX component or a standalone HTML file.",
      },
    ],
    link: { label: "Read the generator guide", href: "/docs/generator" },
    image: images.showcase,
  },
  {
    slug: "design-critic",
    date: "2026-12-13",
    title: "The Design Critic",
    summary:
      "Upload a screenshot or paste a URL, and see every issue pinned where it happens.",
    patch: { art: "lens", label: "Design Critic" },
    changes: [
      {
        kind: "New",
        text: "Checks spacing, alignment, contrast, typography, hierarchy and accessibility.",
      },
      {
        kind: "New",
        text: "Each issue has a severity, an explanation and a suggested fix.",
      },
      {
        kind: "New",
        text: "Public URLs are captured at desktop and phone widths.",
      },
    ],
    link: { label: "Read the critic guide", href: "/docs/critic" },
    image: images.bentoPinned,
  },
  {
    slug: "accounts",
    date: "2026-11-17",
    title: "Sign In Without a Password",
    summary: "Enter your email, open the link we send, and you’re in.",
    patch: { art: "key", label: "Accounts" },
    changes: [
      { kind: "New", text: "Sign in with a link sent to your email." },
      { kind: "New", text: "A dashboard and settings for your account." },
    ],
  },
  {
    slug: "docs-and-guides",
    date: "2026-11-08",
    title: "Docs, Pricing and a Blog",
    summary: "Everything you need to see how Glisten works and what it costs.",
    patch: { art: "planet", label: "Docs & Guides" },
    changes: [
      {
        kind: "New",
        text: "Guides for the critic, the generator and credits.",
      },
      { kind: "New", text: "Clear pricing for every plan." },
      { kind: "New", text: "A blog you can follow by RSS." },
      {
        kind: "Fixed",
        text: "The homepage shows its opening picture when reduced motion is on.",
      },
    ],
    link: { label: "Open the docs", href: "/docs" },
  },
];
