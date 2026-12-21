/** `hint` and `link` may save someone the wait for a reply. */
export const contactTopics = [
  {
    value: "general",
    label: "General question",
    hint: "The quickest answer may already be in the",
    link: { label: "FAQ", href: "/docs/faq" },
    placeholder: "What would you like to know?",
  },
  {
    value: "early-access",
    label: "Tell me when it launches",
    hint: "We’ll email you when Glisten opens to everyone.",
    link: null,
    placeholder: "What would you use Glisten for?",
  },
  {
    value: "billing",
    label: "Billing",
    hint: "Cancelling and money back are covered in the",
    link: { label: "refund policy", href: "/refunds" },
    placeholder: "What went wrong, and roughly when?",
  },
  {
    value: "feedback",
    label: "Feedback or a bug",
    hint: "For a bug, tell us which page you were on and what you expected.",
    link: null,
    placeholder: "What happened, or what could be better?",
  },
] as const;

export type ContactTopic = (typeof contactTopics)[number]["value"];

export const contactLimits = { name: 100, email: 254, message: 5000 } as const;
