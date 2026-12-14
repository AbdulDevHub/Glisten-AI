"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { sendJson } from "@/lib/send-json";

/**
 * Opens the workspace of the item on this page when a link led to another
 * one, so the switcher, lists and settings match what's on screen.
 */
export default function SwitchTo({ teamId }: { teamId: string | null }) {
  const router = useRouter();
  useEffect(() => {
    sendJson("/api/team/switch", "POST", { teamId }).then(
      () => router.refresh(),
      () => {},
    );
  }, [teamId, router]);
  return null;
}
