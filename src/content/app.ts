/** Signed-in app navigation and copy. */
export const appNav = [
  { label: "Dashboard", href: "/app" },
  { label: "Projects", href: "/app/projects" },
  { label: "Critic", href: "/app/critic" },
  { label: "Generator", href: "/app/generator" },
  { label: "Settings", href: "/app/settings" },
] as const;

export const critic = {
  title: "Critic",
  body: "Upload a screenshot or enter a URL and get pinned, prioritised design feedback with a score. Each critique is saved to a project, so you can compare versions.",
  closed:
    "Hosted critiques open when billing launches. Until then, the critic is limited to the team building Glisten AI.",
} as const;

export const projects = {
  title: "Projects",
  body: "Each project keeps every critique of a design, so you can see how its score changes between versions.",
  empty: "No projects yet. Run your first critique to create one.",
} as const;

export const comingSoon = {
  generator: {
    title: "Generator",
    body: "Describe a component or start from a critique, and get a streamed React + Tailwind file with a live preview. It ships after the critic.",
  },
} as const;
