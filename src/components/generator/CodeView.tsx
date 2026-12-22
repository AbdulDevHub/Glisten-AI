"use client";

import { useEffect, useRef } from "react";

/** Read-only code; follows the end while it streams unless scrolled away. */
export default function CodeView({
  code,
  live,
}: {
  code: string;
  live: boolean;
}) {
  const box = useRef<HTMLPreElement>(null);
  const following = useRef(true);

  useEffect(() => {
    if (live && following.current && box.current) {
      box.current.scrollTop = box.current.scrollHeight;
    }
  }, [code, live]);

  return (
    <pre
      ref={box}
      tabIndex={0}
      aria-label="Generated code"
      onScroll={(event) => {
        const { scrollHeight, scrollTop, clientHeight } = event.currentTarget;
        following.current = scrollHeight - scrollTop - clientHeight < 48;
      }}
      className="size-full overflow-auto p-5 font-mono text-sm leading-relaxed text-slate-200 outline-none ring-inset ring-yellow-300 [scrollbar-color:rgba(191,219,254,0.35)_transparent] focus-visible:ring-2"
    >
      <code>
        {code ||
          (live
            ? "Thinking about the design…"
            : "This version has no code to show.")}
      </code>
    </pre>
  );
}
