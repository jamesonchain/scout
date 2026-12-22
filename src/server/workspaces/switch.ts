import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { members } from "@/db/schema/members";
import { users } from "@/db/schema/users";

/** Makes a workspace the user's current one. Returns false if they aren't a member. */
export async function switchWorkspace(userId: string, workspaceId: string): Promise<boolean> {
  const [membership] = await db
    .select({ id: members.id })
    .from(members)
    .where(
      and(
        eq(members.userId, userId),
        eq(members.workspaceId, workspaceId),
        eq(members.status, "active"),
      ),
    )
    .limit(1);
  if (!membership) return false;

  await db.update(users).set({ lastWorkspaceId: workspaceId }).where(eq(users.id, userId));
  return true;
}
