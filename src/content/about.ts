export const REPO_URL = "https://github.com/AbdulDevHub/Glisten-AI";
export const MAKER_URL = "https://github.com/AbdulDevHub";

/** The day the commits below were counted. */
export const countedOn = "December 21, 2026";

/**
 * Glisten's story, oldest first. `commits` are real, and drawn as one star
 * each. To count again (and update `countedOn`):
 * git log --no-merges --format=%ad --date=format:%Y-%m | sort | uniq -c
 */
export const chapters = [
  {
    when: "2024",
    title: "A Page for a Made-Up Product",
    body: "Glisten began as a design-course project: one dark, animated landing page. The product it was selling didn’t exist.",
    commits: 20,
  },
  {
    when: "Until Late 2026",
    title: "Two Quiet Years",
    body: "The course was over, and the page stayed almost exactly as it was.",
    commits: 0,
  },
  {
    when: "November 2026",
    title: "Making It Real",
    body: "Work started on the product the page describes. The site was rebuilt and gained docs, pricing, a blog and a way to sign in.",
    commits: 11,
  },
  {
    when: "December 2026",
    title: "The Product Behind the Page",
    body: "The critic and the generator work, with credits, your own API keys and team workspaces around them. They aren’t open to everyone yet.",
    commits: 63,
  },
];
