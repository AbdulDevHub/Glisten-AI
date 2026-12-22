import type { Config } from "tailwindcss";
import typography from "@tailwindcss/typography";
import plugin from "tailwindcss/plugin";

export default {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-dm-sans)"],
      },
    },
  },
  plugins: [
    typography,
    // The homepage's scroll story needs motion and some height. Without them
    // it's a plain list. Teardown.tsx checks for the same.
    plugin(({ addVariant }) => {
      addVariant(
        "story",
        "@media (prefers-reduced-motion: no-preference) and (min-height: 600px)",
      );
      addVariant(
        "still",
        "@media (prefers-reduced-motion: reduce), (max-height: 599.98px)",
      );
    }),
  ],
} satisfies Config;
