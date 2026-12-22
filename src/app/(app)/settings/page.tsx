import type { Metadata } from "next";
import { SettingsSection } from "@/components/settings/settings-section";
import { WorkspaceNameForm } from "@/components/settings/workspace-name-form";
import { planDisplayName } from "@/config/plans";
import { formatRelativeTime } from "@/lib/format";
import { canManageWorkspace } from "@/server/workspaces/settings";
import { requireWorkspace } from "@/server/workspaces/current";

export const metadata: Metadata = { title: "Settings" };

export default async function GeneralSettingsPage() {
  const { workspace, role } = await requireWorkspace();
  return (
    <div className="flex flex-col gap-6">
      <WorkspaceNameForm name={workspace.name} canEdit={canManageWorkspace(role)} />
      <SettingsSection title="Workspace details">
        <dl className="grid gap-4 text-sm sm:grid-cols-3">
          <div className="flex flex-col gap-1">
            <dt className="text-muted-foreground">Plan</dt>
            <dd>{planDisplayName(workspace.planId)}</dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-muted-foreground">Workspace ID</dt>
            <dd className="num truncate text-xs">{workspace.id}</dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-muted-foreground">Created</dt>
            <dd>{formatRelativeTime(workspace.createdAt)}</dd>
          </div>
        </dl>
      </SettingsSection>
    </div>
  );
}
