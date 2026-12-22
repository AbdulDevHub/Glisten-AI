import type { MDXComponents } from "mdx/types";
import Link from "next/link";

import { slugify } from "@/lib/slugify";

const components: MDXComponents = {
  // Wide tables scroll inside their own box instead of the whole page.
  table: (props) => (
    <div className="my-8 overflow-x-auto">
      <table {...props} className="my-0" />
    </div>
  ),
  // So a table of contents can link to each section.
  h2: ({ children, ...props }) => (
    <h2
      id={typeof children === "string" ? slugify(children) : undefined}
      {...props}
    >
      {children}
    </h2>
  ),
  // Internal links use client-side navigation; external ones open normally.
  a: ({ href = "", children, ...props }) =>
    href.startsWith("/") ? (
      <Link href={href} {...props}>
        {children}
      </Link>
    ) : (
      <a href={href} target="_blank" rel="noreferrer" {...props}>
        {children}
      </a>
    ),
};

export function useMDXComponents(): MDXComponents {
  return components;
}
