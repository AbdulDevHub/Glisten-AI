import {
  MAX_QUALITY_MULTIPLIER,
  priceLabel,
  PRO,
  runCost,
  TEAM,
  TOP_UP,
} from "@/lib/billing/costs";

/** Plans agreed in context/BUILD_PLAN.md. Charged amounts come from costs.ts. */
export type Plan = {
  name: string;
  price: string;
  period: string;
  summary: string;
  features: string[];
  highlight?: boolean;
};

export const plans: Plan[] = [
  {
    name: "BYOK",
    price: "$0",
    period: "forever",
    summary:
      "Use your own Claude or OpenAI API key. You pay your provider directly.",
    features: [
      "Critic and generator, every feature",
      "Your key is encrypted at rest and never logged",
      "Usage billed by your AI provider, not by us",
      "Unlimited projects and version history",
    ],
  },
  {
    name: "Pro",
    price: priceLabel(PRO),
    period: "per month",
    summary: "Hosted AI, no API key needed.",
    features: [
      `${PRO.monthlyCredits} credits every month`,
      "Runs on Claude Sonnet, with Max quality on Claude Opus",
      `Top-up packs: ${TOP_UP.credits} credits for ${priceLabel(TOP_UP)}`,
      "Everything in BYOK",
    ],
    highlight: true,
  },
  {
    name: "Team",
    price: priceLabel(TEAM),
    period: "per seat / month",
    summary: "Shared projects and pooled credits for small teams.",
    features: [
      `${TEAM.monthlyCredits} credits per seat, pooled across the team`,
      "Shared workspace and projects",
      "Invites and member roles",
      "The same models, Max quality and top-ups as Pro",
    ],
  },
];

export const creditCosts = [
  {
    action: "Critique a screenshot or URL",
    credits: String(runCost("critique", false)),
  },
  {
    action: "Generate a component or page",
    credits: String(runCost("generate", false)),
  },
  {
    action: "Tweak a generation in chat",
    credits: String(runCost("tweak", false)),
  },
  {
    action: "Max quality (Claude Opus)",
    credits: `×${MAX_QUALITY_MULTIPLIER}`,
  },
];

export type Faq = { question: string; answer: string };

export const pricingFaqs: Faq[] = [
  {
    question: "Is there a free plan?",
    answer:
      "BYOK is free: bring your own Claude or OpenAI key and you only pay your provider. There is no free hosted usage, because every hosted run costs us real money on the AI provider's side.",
  },
  {
    question: "What is a credit?",
    answer:
      "A credit is one unit of hosted AI work. A critique costs 1 credit, a generation 2 and a chat tweak 1. Max quality runs on Claude Opus and costs twice as much.",
  },
  {
    question: "Do unused credits roll over?",
    answer: `No. Your monthly credits reset at each renewal. For busy months there are top-up packs (${TOP_UP.credits} credits for ${priceLabel(TOP_UP)}), which don't expire.`,
  },
  {
    question: "Does this use my Claude.ai subscription?",
    answer:
      "No. Hosted runs use Glisten's own API account, and BYOK runs use the API key you add. Neither touches your Claude.ai or ChatGPT subscription limits.",
  },
  {
    question: "How do team seats work?",
    answer:
      "The team's owner chooses how many seats to pay for, then invites people by email. Seats can be added at any time for the rest of the month, with a matching share of credits, or removed from the next renewal. Pro is separate: it covers your personal workspace.",
  },
  {
    question: "Can I cancel anytime?",
    answer:
      "Yes. You keep access until the end of the billing period you paid for. See the refund policy for details.",
  },
  {
    question: "When can I sign up?",
    answer:
      "Glisten is still in development. Plans open when the app launches; use the contact form if you want to hear when that happens.",
  },
];
