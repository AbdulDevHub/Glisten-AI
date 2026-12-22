import type { NextConfig } from "next";
import createMDX from "@next/mdx";
import { withBotId } from "botid/next/config";

/** Where withBotId serves its check, on each address this deploy can have. */
const botCheckFrames = [
  process.env.VERCEL_URL,
  process.env.VERCEL_BRANCH_URL,
  process.env.VERCEL_PROJECT_PRODUCTION_URL,
].flatMap((host) =>
  host
    ? [
        `https://${host}/149e9513-01fa-4fb0-aad4-566afd725d1b/2d206a39-8ed7-437e-a3be-862e0f06eea3/`,
      ]
    : [],
);

/** The card fields on our checkout page, and the bank's approval step. */
const stripeFrames = [
  "https://js.stripe.com",
  "https://*.js.stripe.com",
  "https://hooks.stripe.com",
];

const nextConfig: NextConfig = {
  images: {
    // Next 16 only allows quality 75 by default; the design uses 90 and 100.
    qualities: [75, 90, 100],
  },
  // The URL capture's Chromium binary is loaded at runtime, so file tracing
  // misses it; ship it with the critic route.
  outputFileTracingIncludes: {
    "/api/critic": ["./node_modules/@sparticuz/chromium/bin/**"],
  },
  async headers() {
    // Besides these, the only frames are the generator's srcdoc previews.
    // Blocking every other frame URL stops generated code from navigating its
    // preview to another site. Vercel's preview toolbar needs a frame too.
    const frames = [
      ...stripeFrames,
      ...botCheckFrames,
      ...(process.env.VERCEL_ENV === "preview" ? ["https://vercel.live"] : []),
    ].join(" ");
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: `frame-src ${frames}` },
        ],
      },
      {
        // Stripe's card fields load our font from inside their own frames.
        source: "/fonts/:path*",
        headers: [{ key: "Access-Control-Allow-Origin", value: "*" }],
      },
    ];
  },
  async redirects() {
    return [
      // The old placeholder case studies became use-case stories in phase 2.
      {
        source: "/case-study/:slug*",
        destination: "/use-cases",
        permanent: true,
      },
    ];
  },
};

const withMDX = createMDX({
  // Plugins are named as strings so Turbopack can load them.
  options: { remarkPlugins: ["remark-gfm"] },
});

export default withBotId(withMDX(nextConfig));
