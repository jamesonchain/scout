import type { Metadata } from "next";
import { InviteForm } from "@/components/settings/invite-form";
import { MemberList } from "@/components/settings/member-list";
import { seatLimit } from "@/lib/invites";
import { listMembers } from "@/server/workspaces/members";
import { canManageWorkspace } from "@/server/workspaces/settings";
import { requireWorkspace } from "@/server/workspaces/current";

export const metadata: Metadata = { title: "Team settings" };

export default async function TeamSettingsPage() {
  const { user, workspace, role } = await requireWorkspace();
  const members = await listMembers(workspace.id);
  const canManage = canManageWorkspace(role);

  return (
    <div className="flex flex-col gap-8">
      <InviteForm seatsUsed={members.length} seatLimit={seatLimit(workspace.planId)} canInvite={canManage} />
      <MemberList
        canManage={canManage}
        members={members.map((m) => ({
          id: m.id,
          email: m.email,
          name: m.name,
          image: m.image,
          role: m.role,
          status: m.status,
          inviteExpiresAt: m.inviteExpiresAt?.toISOString() ?? null,
          isYou: m.email === user.email.toLowerCase(),
        }))}
      />
    </div>
  );
}
