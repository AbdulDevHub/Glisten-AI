export const featuresMeta = {
  title: "Features",
  description:
    "A design critic that pins issues on your screenshots, and a generator that writes React + Tailwind code. Connected by Fix with AI.",
};

/** What the critic looks for. Each has a drawing in `CheckGrid.tsx`. */
export const checks = [
  {
    id: "spacing",
    title: "Spacing",
    body: "Uneven padding, cramped groups and gaps that don’t match.",
  },
  {
    id: "alignment",
    title: "Alignment",
    body: "Things that almost line up, and ragged edges.",
  },
  {
    id: "contrast",
    title: "Contrast",
    body: "Text below the WCAG guidelines and controls that are hard to see.",
  },
  {
    id: "typography",
    title: "Typography",
    body: "Too many sizes or weights, and lines too long to read.",
  },
  {
    id: "hierarchy",
    title: "Hierarchy",
    body: "Buttons that compete, and no clear place to look first.",
  },
  {
    id: "accessibility",
    title: "Accessibility",
    body: "Small tap targets, and meaning shown by color alone.",
  },
] as const;

export type CheckId = (typeof checks)[number]["id"];

/** `example` is what the picture shows being asked for. */
export const waysIn = [
  {
    title: "A Prompt",
    body: "Describe the page or component you need.",
    example: "“A landing page for a small coffee roaster”",
  },
  {
    title: "A Picture",
    body: "Attach a screenshot or sketch to follow.",
    example: "“Follow the layout of my sketch”",
  },
  {
    title: "A Critique",
    body: "Send every issue over with Fix with AI.",
    example: "“Fix every issue from the critique”",
  },
];

export const waysOut = [
  { title: "TSX", body: "One component to paste into your React project." },
  { title: "HTML", body: "A standalone file that opens in any browser." },
];
