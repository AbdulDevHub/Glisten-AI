/**
 * How much people can run. No imports, so pages can quote these numbers.
 *
 * Own-key runs cost no credits, but they still use Vercel's monthly allowance
 * (compute, image storage and uploads), and going over it can take every site
 * on the account offline. `together` keeps all free accounts well below it.
 */
export const LIMITS = {
  runsAtOnce: 3,
  /** For people who can buy a plan (see lib/ai/access.ts). */
  runsPerDay: 100,
  free: {
    runsPerDay: 20,
    websitesPerDay: 3,
    savedCritiques: 50,
  },
  together: {
    runsPerDay: 100,
    websitesPerDay: 10,
    imagesPerDay: 40,
    savedImages: 800,
  },
} as const;

/** With `savedImages`, keeps storage under the 1 GB that's included. */
export const MAX_IMAGE_BYTES = 1024 * 1024;

/** Images one run stores. A website is captured at two widths. */
export const IMAGES = { none: 0, upload: 1, website: 2 } as const;
