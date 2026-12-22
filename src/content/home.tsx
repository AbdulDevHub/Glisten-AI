import type { Severity } from "@/lib/critic/types";

import { images } from "./images";
import type { ImageAsset, LinkItem } from "./types";

export type CallToActionContent = {
  heading: string;
  button: LinkItem;
};

export const homeMeta = {
  title: "Glisten AI: AI Design Critic and UI Generator",
  description:
    "Glisten AI critiques your UI screenshots and turns the fixes into clean React and Tailwind code.",
};

export const callToAction: CallToActionContent = {
  heading: "Be There When It Opens",
  button: {
    label: "Tell me when it launches",
    href: "/contact?topic=early-access",
  },
};

export const hero = {
  heading: "Find the Flaws, Ship the Fix",
  body: "Glisten reviews your interface, pins every issue it finds, and writes the React and Tailwind code that fixes it.",
  primary: callToAction.button,
  secondary: { label: "Fix a sample page", href: "/features" },
};

/** A flaw in the homepage's sample page (`SamplePage.tsx`). */
export type Flaw = {
  severity: Severity;
  title: string;
  problem: string;
  /** Classes the sample really uses, so the code shown is the fix. */
  before: string;
  after: string;
};

export const flaws: Flaw[] = [
  {
    severity: "high",
    title: "Saturn Is in the Way",
    problem:
      "The picture sits on top of the words. Move it to the empty side of the page.",
    before: "right-[22rem]",
    after: "right-12",
  },
  {
    severity: "medium",
    title: "The Heading Gets Lost",
    problem:
      "It’s barely larger than the text under it, so nothing tells you where to start reading.",
    before: "text-2xl font-normal",
    after: "text-7xl font-bold",
  },
  {
    severity: "high",
    title: "The Text Is Too Dark",
    problem:
      "Violet words on a violet sky. On a phone turned down for the dark, they disappear.",
    before: "text-[#6f68c4]",
    after: "text-[#ebe9ff]",
  },
  {
    severity: "medium",
    title: "The Buttons Are Tiny",
    problem:
      "Booking is the whole point of the page, and the button is 26 pixels tall. A thumb needs about 44.",
    before: "px-3 py-1 text-xs",
    after: "px-7 py-4 text-lg",
  },
];

/** The two stops after the last flaw. */
export const endings = [
  {
    title: "Four Fixes Later",
    body: "Same words, same planet. Now you can read it, and you know what to press.",
  },
  {
    title: "The Other Side Is Code",
    body: "Every fix is already in the component. Copy it as React and Tailwind, or download a standalone HTML file.",
  },
];

export const screens: {
  heading: string;
  body: string;
  tabs: { label: string; text: string; image: ImageAsset; place: string }[];
} = {
  heading: "Now With Your Page",
  body: "Upload a screenshot or paste a URL. These are screens from the app, reviewing a sample coffee shop.",
  tabs: [
    {
      label: "Critique",
      text: "Each issue is pinned where it happens, with a severity, a reason and a fix.",
      image: images.hero,
      place:
        "object-left max-sm:absolute max-sm:inset-x-0 max-sm:bottom-0 max-sm:h-[141%] sm:object-bottom",
    },
    {
      label: "New version",
      text: "Send the critique to the generator and it rebuilds the page with the issues addressed.",
      image: images.bentoGenerate,
      place: "object-left-top h-full",
    },
    {
      label: "Code",
      text: "Ask for changes in chat until it’s right, then take the component with you.",
      image: images.showcase,
      place: "object-left-top h-full",
    },
  ],
};

/** A tool Glisten really works with: an AI provider, or what its code is for. */
export type StackTool = {
  id:
    | "claude"
    | "openai"
    | "gemini"
    | "react"
    | "typescript"
    | "tailwind"
    | "nextjs"
    | "vercel";
  name: string;
};

export const stack: { heading: string; body: string; tools: StackTool[] } = {
  heading: "Works With Your Stack",
  body: "Bring your own Claude, OpenAI or Gemini key, and get code that drops straight into React, Tailwind and Next.js projects, ready to deploy on Vercel or anywhere else.",
  tools: [
    { id: "claude", name: "Claude" },
    { id: "openai", name: "OpenAI" },
    { id: "gemini", name: "Gemini" },
    { id: "react", name: "React" },
    { id: "typescript", name: "TypeScript" },
    { id: "tailwind", name: "Tailwind CSS" },
    { id: "nextjs", name: "Next.js" },
    { id: "vercel", name: "Vercel" },
  ],
};
