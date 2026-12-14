import type { NextConfig } from "next";
import createMDX from "@next/mdx";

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
    // The only frames are the generator's srcdoc previews. Blocking every other
    // frame URL stops generated code from navigating its preview to another
    // site. Vercel's preview toolbar needs its own frame.
    const frames =
      process.env.VERCEL_ENV === "preview" ? "https://vercel.live" : "'none'";
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: `frame-src ${frames}` },
        ],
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

export default withMDX(nextConfig);
