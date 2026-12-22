import type { Metadata } from "next";

import KeySettings from "@/components/billing/KeySettings";
import Notice from "@/components/Notice";
import { settings } from "@/content/app";
import { canUseTools } from "@/lib/ai/access";
import { getRunWith, listKeys } from "@/lib/keys/store";
import { requireSession } from "@/lib/session";
import { getWorkspace } from "@/lib/workspaces";

export const metadata: Metadata = { title: "API Keys" };

export default async function KeysPage() {
  const { user } = await requireSession("/app/settings/keys");
  if (!canUseTools(user.email)) return <Notice>{settings.closed}</Notice>;

  const workspace = await getWorkspace();
  const [keys, runWith] = await Promise.all([
    listKeys(user.id),
    getRunWith(workspace),
  ]);
  return (
    <>
      <p className="max-w-2xl text-pretty text-lg text-slate-300">
        {settings.keys}
      </p>
      <KeySettings
        key={workspace.teamId}
        team={
          workspace.teamId
            ? { id: workspace.teamId, name: workspace.name }
            : undefined
        }
        runWith={runWith}
        saved={Object.fromEntries(
          keys.map(({ provider, lastFour }) => [provider, lastFour]),
        )}
      />
    </>
  );
}
