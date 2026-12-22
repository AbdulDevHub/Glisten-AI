import type { RunAction } from "@/lib/billing/costs";

import { images } from "./images";
import type { Plan } from "./pricing";
import type { ImageAsset } from "./types";

/** A step's picture, drawn in `StepPicture.tsx`. */
export type StepPictureId =
  | "widths"
  | "critique"
  | "fix"
  | "score"
  | "clients"
  | "pins"
  | "preview"
  | "versions"
  | "upload"
  | "issue";

/**
 * Example workflows for the kinds of people Glisten is built for.
 * These are illustrations, not customer stories: never add names, logos or
 * results here unless they come from a real, consenting customer.
 */
export type UseCase = {
  slug: string;
  title: string;
  description: string;
  linkLabel: string;
  /** One short line for the use cases page. */
  hook: string;
  /** Used on the homepage and at the top of its own page. */
  image: ImageAsset;
  /** The constellation on the use case pages. */
  cover: "rocket" | "briefcase" | "pencil";
  metaDescription: string;
  problem: string;
  steps: { title: string; body: string; picture: StepPictureId }[];
  /** The runs that one time through the steps takes. */
  runs: RunAction[];
  plan: { id: Plan["id"]; text: string };
  /** A closing remark under the steps. */
  note?: string;
};

export const useCases: UseCase[] = [
  {
    slug: "indie-developers",
    title: "Indie Developers",
    description:
      "You can ship features fast, but nobody reviews your UI. Glisten gives you a design pass before you launch.",
    linkLabel: "See the indie developer workflow",
    hook: "Get a design review before you launch.",
    image: images.useCaseIndie,
    cover: "rocket",
    metaDescription:
      "How an indie developer can use Glisten AI to review and polish a UI before launch.",
    problem:
      "Solo builders rarely have a designer on hand. Pages ship with uneven spacing, low-contrast text and buttons that compete for attention, and nobody points it out until users leave.",
    steps: [
      {
        title: "Paste Your URL",
        body: "Give Glisten the public address of your staging site. It captures the page at desktop and phone widths.",
        picture: "widths",
      },
      {
        title: "Read the Critique",
        body: "Every issue is pinned to the spot where it happens, with a severity and a suggested fix, plus an overall score.",
        picture: "critique",
      },
      {
        title: "Fix with AI",
        body: "Send the critique to the generator and get a revised React and Tailwind component to compare against yours.",
        picture: "fix",
      },
      {
        title: "Ship and Check Again",
        body: "Run the critique again on the new version. The score history shows whether the changes helped.",
        picture: "score",
      },
    ],
    runs: ["critique", "generate", "critique"],
    plan: {
      id: "byok",
      text: "If you already have a Claude, OpenAI or Gemini API key, BYOK is free and you pay your provider directly. Without one, Pro includes hosted credits every month.",
    },
  },
  {
    slug: "agencies",
    title: "Agencies",
    description:
      "Run a consistent design review on every client page before it goes out, and share the results with the team.",
    linkLabel: "See the agency workflow",
    hook: "Hold every client page to one standard.",
    image: images.useCaseAgency,
    cover: "briefcase",
    metaDescription:
      "How a small agency can use Glisten AI for consistent design reviews across client projects.",
    problem:
      "Design reviews at small agencies depend on who has time that week. The same uneven spacing, unreadable contrast and weak hierarchy slip through on one project and get caught on another.",
    steps: [
      {
        title: "Make a Project per Client",
        body: "Upload each page or screen to its client’s project. Everyone on the team sees the same work.",
        picture: "clients",
      },
      {
        title: "Review by the Pins",
        body: "Use the critique as a checklist. A pin points at the exact problem, so nobody has to describe where it is.",
        picture: "pins",
      },
      {
        title: "Try an Alternative",
        body: "When a client asks what a section would look like another way, generate it, adjust it in chat and hand the code to a developer to refine.",
        picture: "preview",
      },
      {
        title: "Show the Progress",
        body: "Each project keeps its versions, so you can show a client how a page changed between rounds.",
        picture: "versions",
      },
    ],
    runs: ["critique", "generate", "tweak"],
    plan: {
      id: "team",
      text: "Team pools the credits of every seat and gives everyone you invite the same projects.",
    },
  },
  {
    slug: "design-students",
    title: "Design Students",
    description:
      "Get specific, explained feedback on your work between critiques, and learn why a layout feels off.",
    linkLabel: "See the student workflow",
    hook: "Learn why a layout feels off.",
    image: images.useCaseStudent,
    cover: "pencil",
    metaDescription:
      "How a design student can use Glisten AI for explained feedback on UI work.",
    problem:
      "Class critiques happen once a week. In between, it’s hard to tell whether a layout feels off because of spacing, type scale or contrast, and “make it pop” doesn’t help.",
    steps: [
      {
        title: "Upload a Frame",
        body: "Export a frame from your design tool as a PNG, JPEG or WebP, and upload the image.",
        picture: "upload",
      },
      {
        title: "Learn the Reason",
        body: "Each pinned issue names the principle involved, such as alignment or hierarchy, and explains the fix, so you learn why as well as what.",
        picture: "issue",
      },
      {
        title: "Revise and Compare",
        body: "Upload the new version and compare the scores.",
        picture: "score",
      },
    ],
    runs: ["critique", "critique"],
    plan: {
      id: "byok",
      text: "BYOK is free, so the only cost is what you spend on your own API key.",
    },
    note: "Glisten is a second opinion. It doesn’t replace your instructors or classmates, so weigh its suggestions like any other feedback.",
  },
];

export function getUseCase(slug: string) {
  return useCases.find((useCase) => useCase.slug === slug);
}
