"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";

import NavBar from "@/components/NavBar";
import { site } from "@/content/site";

/** Pixels in one direction before the menu reacts, so it doesn't flicker. */
const SLACK = 8;

/** The menu. It leaves as you scroll down and comes back as you scroll up. */
export default function Header() {
  const [hidden, setHidden] = useState(false);
  const [atTop, setAtTop] = useState(true);

  useEffect(() => {
    let last = window.scrollY;
    function onScroll() {
      const now = window.scrollY;
      setAtTop(now < 24);
      if (now < 160) setHidden(false);
      else if (Math.abs(now - last) < SLACK) return;
      else setHidden(now > last);
      last = now;
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      // Someone tabbing back into the menu has to see it.
      onFocus={() => setHidden(false)}
      // It moves with `top`, not a transform: the phone menu inside is fixed to
      // the screen, and a transform would fix it to the header instead.
      className={clsx(
        "site-header sticky z-50 transition-[top] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
        hidden ? "-top-28" : "top-0",
      )}
    >
      {/* Its own layer: a blur on the header would trap the phone menu in it. */}
      <div
        aria-hidden
        className={clsx(
          "absolute inset-0 border-b border-slate-100/10 bg-[#070815]/85 backdrop-blur-md transition-opacity duration-300",
          atTop && "opacity-0",
        )}
      />
      <div className="relative">
        <NavBar navigation={site.navigation} />
      </div>
    </header>
  );
}
