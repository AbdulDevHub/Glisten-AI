import { images } from "./images";
import type { ImageAsset, LinkItem, Rich } from "./types";

/** One step of the loop on the homepage's orbit. */
export type LoopStep = {
  title: string;
  body: string;
  image: ImageAsset;
};

export type HeroContent = {
  heading: string;
  body: string;
  primary: LinkItem;
  secondary: LinkItem;
  steps: LoopStep[];
};

/** Tools Glisten actually works with (AI providers and the code it outputs). */
export type IntegrationIcon =
  "claude" | "openai" | "react" | "tailwind" | "nextjs" | "vercel";

export type IntegrationsContent = {
  heading: string;
  body: Rich;
  icons: IntegrationIcon[];
};

export type CallToActionContent = {
  heading: string;
  button: LinkItem;
};

export const homeMeta = {
  title: "Glisten AI: AI Design Critic and UI Generator",
  description:
    "Glisten AI critiques your UI screenshots and turns the fixes into clean React and Tailwind code.",
};

export const hero: HeroContent = {
  heading: "Design Feedback That Comes With the Fix",
  body: "Glisten pins every issue in your interface, explains why it matters, and writes the React and Tailwind code that fixes it.",
  primary: { label: "See how it works", href: "/features" },
  secondary: { label: "View pricing", href: "/pricing" },
  steps: [
    {
      title: "Review",
      body: "Upload a screenshot or paste a URL. Each issue is pinned where it happens, with a severity and a fix.",
      image: images.hero,
    },
    {
      title: "Fix",
      body: "Send the critique to the generator. It writes a new version that addresses every issue.",
      image: images.bentoGenerate,
    },
    {
      title: "Ship",
      body: "Ask for changes in chat, then export a React component or a standalone HTML file.",
      image: images.showcase,
    },
  ],
};

export const integrations: IntegrationsContent = {
  heading: "Works With Your Stack",
  body: (
    <p>
      Bring your own Claude or OpenAI key, and get code that drops straight into
      React, Tailwind and Next.js projects, ready to deploy on Vercel or
      anywhere else.
    </p>
  ),
  icons: ["claude", "openai", "react", "tailwind", "nextjs", "vercel"],
};

export const callToAction: CallToActionContent = {
  heading: "Be There When It Opens",
  button: {
    label: "Tell me when it launches",
    href: "/contact?topic=early-access",
  },
};
