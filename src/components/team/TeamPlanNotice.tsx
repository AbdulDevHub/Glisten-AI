import Link from "next/link";

import Notice from "@/components/Notice";
import { textLinkClass } from "@/components/textLink";
import { team } from "@/content/app";
import { canManageBilling, type Role } from "@/lib/roles";

/** Shown instead of a form while a team has no plan. */
export default function TeamPlanNotice({ role }: { role: Role }) {
  return (
    <Notice>
      {team.readOnly}{" "}
      {canManageBilling(role) ? (
        <Link href="/app/settings/billing" className={textLinkClass}>
          Choose seats and subscribe
        </Link>
      ) : (
        "Ask the team's owner to subscribe."
      )}
    </Notice>
  );
}
