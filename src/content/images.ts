import type { ImageAsset } from "./types";

/**
 * Every content image in /public/images, with intrinsic sizes.
 * The hero, bento and showcase images are screenshots of real runs in the app,
 * on a made-up coffee shop. Retake them when those screens change.
 */
export const images = {
  hero: {
    src: "/images/hero-critique.png",
    alt: "A Glisten critique of a sample coffee shop page: a score of 83, numbered pins on the design, and a contrast issue with its fix",
    width: 2670,
    height: 1416,
  },
  heroMobile: {
    src: "/images/hero-critique-mobile.png",
    alt: "A Glisten critique of a sample coffee shop page, with numbered pins and a contrast issue with its fix",
    width: 1134,
    height: 1776,
  },
  bentoGenerate: {
    src: "/images/bento-generate.png",
    alt: "The generator's preview of a sample coffee shop landing page",
    width: 1632,
    height: 948,
  },
  bentoPinned: {
    src: "/images/bento-pinned.png",
    alt: "Numbered pins marking issues on a sample design",
    width: 1416,
    height: 360,
  },
  bentoFix: {
    src: "/images/bento-fix.png",
    alt: "The generator fixing every issue from a critique, next to a preview of the new page",
    width: 1160,
    height: 314,
  },
  bentoKeys: {
    src: "/images/bento-keys.png",
    alt: "The Run With setting: Glisten credits, a Claude key or an OpenAI key",
    width: 672,
    height: 390,
  },
  showcase: {
    src: "/images/showcase-code.png",
    alt: "The generator's code view, showing the React component it wrote",
    width: 2520,
    height: 1356,
  },
  useCaseIndie: {
    src: "/images/use-case-indie.jpg",
    alt: "A developer at a desk working on a design system on a wide monitor",
    width: 778,
    height: 454,
  },
  useCaseAgency: {
    // "Team Meeting" by Startup Stock Photos, public domain (CC0), from
    // https://stocksnap.io/photo/team-meeting-69TMH4ITIE
    src: "/images/use-case-agency-team.jpg",
    alt: "A team around a wooden table with laptops, notebooks and drinks",
    width: 960,
    height: 560,
  },
  useCaseStudent: {
    src: "/images/use-case-student.jpg",
    alt: "A designer sketching in a notebook",
    width: 778,
    height: 454,
  },
} satisfies Record<string, ImageAsset>;
