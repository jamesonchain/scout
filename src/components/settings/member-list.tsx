"use client";

import { MoreHorizontal } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { removeMemberAction, revokeInviteAction } from "@/app/(app)/settings/team-actions";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { MemberRole } from "@/db/schema/members";
import { formatRelativeTime } from "@/lib/format";
import { initials } from "@/lib/initials";

export type MemberRow = {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
  role: MemberRole;
  status: "active" | "invited";
  inviteExpiresAt: string | null;
  isYou: boolean;
};

const ROLE_LABEL: Record<MemberRole, string> = { owner: "Owner", admin: "Admin", member: "Member" };

export function MemberList({ members, canManage }: { members: MemberRow[]; canManage: boolean }) {
  const [, startTransition] = useTransition();
  const [visible, removeOptimistic] = useOptimistic(members, (state, id: string) =>
    state.filter((m) => m.id !== id),
  );

  function remove(member: MemberRow) {
    startTransition(async () => {
      removeOptimistic(member.id);
      const result =
        member.status === "invited"
          ? await revokeInviteAction(member.id)
          : await removeMemberAction(member.id);
      if (result.ok) toast.success(result.message);
      else toast.error(result.error ?? "Something went wrong.");
    });
  }

  return (
    <section className="flex flex-col gap-3" aria-labelledby="members-heading">
      <h2 id="members-heading" className="text-sm font-medium">
        Members
      </h2>
      <ul className="divide-y rounded-lg border">
        {visible.map((member) => (
          <li key={member.id} className="flex items-center gap-3 px-4 py-3">
            <Avatar className="size-8">
              {member.image ? <AvatarImage src={member.image} alt="" /> : null}
              <AvatarFallback className="text-xs">{initials(member.name, member.email)}</AvatarFallback>
            </Avatar>
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm font-medium">
                {member.name || member.email}
                {member.isYou ? <span className="font-normal text-muted-foreground"> (you)</span> : null}
              </span>
              <span className="truncate text-xs text-muted-foreground">
                {member.status === "invited" && member.inviteExpiresAt
                  ? `Invite expires ${formatRelativeTime(member.inviteExpiresAt)}`
                  : member.email}
              </span>
            </div>
            {member.status === "invited" ? <Badge variant="outline">Invited</Badge> : null}
            <span className="w-16 text-right text-xs text-muted-foreground">{ROLE_LABEL[member.role]}</span>
            {canManage && member.role !== "owner" && !member.isYou ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${member.email}`}>
                    <MoreHorizontal />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem variant="destructive" onSelect={() => remove(member)}>
                    {member.status === "invited" ? "Revoke invite" : "Remove from workspace"}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <span className="w-7" aria-hidden="true" />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
