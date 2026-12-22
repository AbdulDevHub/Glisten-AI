/**
 * Docs pages. The body of each lives in src/content/docs/<slug>.mdx;
 * add an entry here (in sidebar order) when you add a file.
 */
export type DocSlug =
  "getting-started" | "critic" | "generator" | "credits" | "byok" | "faq";

export type DocEntry = {
  slug: DocSlug;
  title: string;
  description: string;
  /** Its star around the docs home page's title, in percent. */
  map: {
    x: number;
    y: number;
    label: "below" | "below-right" | "below-left" | "right" | "left";
  };
};

export const docs: DocEntry[] = [
  {
    slug: "getting-started",
    title: "Getting Started",
    description: "Create a project and run your first critique and generation.",
    map: { x: 15, y: 76, label: "below" },
  },
  {
    slug: "critic",
    title: "The Critic",
    description: "Upload or capture a UI and read the pinned issues and score.",
    map: { x: 5, y: 50, label: "right" },
  },
  {
    slug: "generator",
    title: "The Generator",
    description: "Generate React + Tailwind code, iterate in chat and export.",
    map: { x: 27, y: 14, label: "below-right" },
  },
  {
    slug: "credits",
    title: "Plans and Credits",
    description: "What each action costs and how credits renew.",
    map: { x: 72, y: 12, label: "below-left" },
  },
  {
    slug: "byok",
    title: "Bring Your Own Key",
    description:
      "Use your own Claude, OpenAI or Gemini API key on the free plan.",
    map: { x: 95, y: 47, label: "left" },
  },
  {
    slug: "faq",
    title: "FAQ",
    description: "Privacy, accuracy, supported formats and more.",
    map: { x: 86, y: 75, label: "below" },
  },
];

export function getDoc(slug: string) {
  return docs.find((doc) => doc.slug === slug);
}
