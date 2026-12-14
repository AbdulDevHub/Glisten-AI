import SwitchTo from "@/components/team/SwitchTo";
import { getWorkspace } from "@/lib/workspaces";

/** On an item's page: opens the workspace it's in, if another one is open. */
export default async function OpenItemWorkspace({
  teamId,
}: {
  teamId: string | null;
}) {
  const open = await getWorkspace();
  return open.teamId === teamId ? null : <SwitchTo teamId={teamId} />;
}
