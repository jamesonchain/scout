import "server-only";
import { and, asc, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { members, type MemberRole } from "@/db/schema/members";
import { users } from "@/db/schema/users";
import { writeAudit } from "@/server/audit/log";
import { canManageWorkspace } from "./settings";

export type TeamMember = {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
  role: MemberRole;
  status: "active" | "invited";
  inviteExpiresAt: Date | null;
  joinedAt: Date | null;
};

/** Everyone in the workspace plus pending invites, owner first. */
export async function listMembers(workspaceId: string): Promise<TeamMember[]> {
  const rows = await db
    .select({
      id: members.id,
      email: members.email,
      name: users.name,
      image: users.image,
      role: members.role,
      status: members.status,
      inviteExpiresAt: members.inviteExpiresAt,
      joinedAt: members.joinedAt,
    })
    .from(members)
    .leftJoin(users, eq(members.userId, users.id))
    .where(eq(members.workspaceId, workspaceId))
    .orderBy(asc(members.createdAt));
  const order: Record<MemberRole, number> = { owner: 0, admin: 1, member: 2 };
  return rows.sort((a, b) => order[a.role] - order[b.role]);
}

/** Removes an active teammate. The owner can't be removed. */
export async function removeMember(input: {
  workspaceId: string;
  memberId: string;
  actor: { id: string; role: MemberRole };
}): Promise<boolean> {
  if (!canManageWorkspace(input.actor.role)) return false;
  const removed = await db
    .delete(members)
    .where(
      and(
        eq(members.id, input.memberId),
        eq(members.workspaceId, input.workspaceId),
        eq(members.status, "active"),
        ne(members.role, "owner"),
      ),
    )
    .returning({ id: members.id, email: members.email });
  if (removed.length === 0) return false;
  await writeAudit({
    action: "member.removed",
    workspaceId: input.workspaceId,
    actorId: input.actor.id,
    targetType: "member",
    targetId: input.memberId,
    metadata: { email: removed[0]?.email },
  });
  return true;
}
