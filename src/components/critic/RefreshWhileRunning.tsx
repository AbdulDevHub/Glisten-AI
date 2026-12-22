"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Looks again every few seconds, so a finished critique appears by itself. */
export default function RefreshWhileRunning() {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) router.refresh();
    }, 5000);
    return () => clearInterval(timer);
  }, [router]);
  return null;
}
