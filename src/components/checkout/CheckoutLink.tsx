import Link from "next/link";

import { primaryButtonClass } from "@/components/critic/styles";
import type { Purchase } from "@/lib/billing/stripe";

/** Opens our checkout page. The page checks everything in the link again. */
export default function CheckoutLink({
  teamId,
  purchase,
  seats,
  children,
}: {
  /** The team that pays; null for the person's own plan. */
  teamId: string | null;
  purchase: Purchase;
  /** For a team's plan. */
  seats?: number;
  children: React.ReactNode;
}) {
  const query = new URLSearchParams({ buy: purchase });
  if (teamId) query.set("team", teamId);
  if (seats) query.set("seats", String(seats));
  return (
    <Link href={`/app/checkout?${query}`} className={primaryButtonClass}>
      {children}
    </Link>
  );
}
