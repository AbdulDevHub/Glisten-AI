import "server-only";

import { readFileSync } from "node:fs";
import path from "node:path";

import { slugify } from "@/lib/slugify";

const WORDS_PER_MINUTE = 220;

/**
 * Reading time and section headings, from an article's MDX file. Keep `##`
 * headings plain text: mdx-components.tsx gives only those an id to link to.
 */
export function readArticle(
  collection: "blog" | "docs" | "legal",
  slug: string,
) {
  const source = readFileSync(
    path.join(process.cwd(), "src/content", collection, `${slug}.mdx`),
    "utf8",
  );
  const lines = source
    .split(/\r?\n/)
    // Imports and components aren't words to read.
    .filter((line) => !/^(import |<)/.test(line));
  const words = lines.join(" ").split(/\s+/).filter(Boolean).length;
  const headings = lines
    .filter((line) => line.startsWith("## "))
    .map((line) => {
      const text = line.slice(3).trim();
      return { id: slugify(text), text };
    });
  return {
    minutes: Math.max(1, Math.round(words / WORDS_PER_MINUTE)),
    headings,
  };
}
