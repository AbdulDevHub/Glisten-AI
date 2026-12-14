/** Signed-in app navigation and copy. */
export const appNav = [
  { label: "Dashboard", href: "/app" },
  { label: "Projects", href: "/app/projects" },
  { label: "Critic", href: "/app/critic" },
  { label: "Generator", href: "/app/generator" },
  { label: "Settings", href: "/app/settings" },
] as const;

export const settingsNav = [
  { label: "Account", href: "/app/settings" },
  { label: "Team", href: "/app/settings/team" },
  { label: "API Keys", href: "/app/settings/keys" },
  { label: "Billing", href: "/app/settings/billing" },
] as const;

export const settings = {
  closed:
    "Plans and API keys open when Glisten launches. Until then, they're limited to the team building it.",
  keys: "Run the critic and generator on your own API key, without credits. Keys are encrypted, used only for your runs, and never shown again after saving.",
  testMode:
    "Payments are in test mode: no real money moves, and credits work only until launch.",
} as const;

export const team = {
  create:
    "Share projects and one pool of credits. You'll own the team and pay for its seats; your personal workspace stays as it is.",
  closed:
    "Teams open when Glisten launches. Until then, only approved accounts can create one, but you can join a team you're invited to.",
  readOnly:
    "This team has no active plan, so it's read-only: everyone can open, copy and export its work, but not run the tools or invite people.",
} as const;

export const critic = {
  title: "Critic",
  body: "Upload a screenshot or enter a URL and get pinned, prioritised design feedback with a score. Each critique is saved to a project, so you can compare versions.",
  closed:
    "The critic opens when Glisten launches. Until then, it's limited to the team building Glisten AI.",
} as const;

export const projects = {
  title: "Projects",
  body: "Each project keeps the critiques and generated components for one design, so you can see how it improves between versions.",
  empty:
    "No projects yet. Run your first critique or generation to create one.",
} as const;

export const generator = {
  title: "Generator",
  body: "Describe a component, add a reference image or start from a critique. You get one React + Tailwind file with a live preview, and you can ask for changes in chat.",
  closed:
    "The generator opens when Glisten launches. Until then, it's limited to the team building Glisten AI.",
} as const;
