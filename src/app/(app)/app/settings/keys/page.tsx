import type { Metadata } from "next";

import KeySettings from "@/components/billing/KeySettings";
import Notice from "@/components/Notice";
import { settings } from "@/content/app";
import { canUseAi } from "@/lib/ai/access";
import { getRunWith, listKeys } from "@/lib/keys/store";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = { title: "API Keys" };

export default async function KeysPage() {
  const { user } = await requireSession("/app/settings/keys");
  if (!canUseAi(user.email)) return <Notice>{settings.closed}</Notice>;

  const [keys, runWith] = await Promise.all([
    listKeys(user.id),
    getRunWith(user.id),
  ]);
  return (
    <>
      <p className="text-slate-300">{settings.keys}</p>
      <KeySettings
        runWith={runWith}
        saved={Object.fromEntries(
          keys.map(({ provider, lastFour }) => [provider, lastFour]),
        )}
      />
    </>
  );
}
