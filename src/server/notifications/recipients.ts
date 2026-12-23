import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { members } from "@/db/schema";

/** Everyone in the workspace, owner first. */
export async function workspaceMemberIds(workspaceId: string): Promise<string[]> {
  const rows = await db
    .select({ userId: members.userId, role: members.role })
    .from(members)
    .where(eq(members.workspaceId, workspaceId));
  return rows
    .sort((a, b) => Number(b.role === "owner") - Number(a.role === "owner"))
    .flatMap((row) => (row.userId ? [row.userId] : []));
}

/** The workspace owner, who hears about billing and anything without a clear person. */
export async function workspaceOwnerId(workspaceId: string): Promise<string | null> {
  const [owner] = await db
    .select({ userId: members.userId })
    .from(members)
    .where(and(eq(members.workspaceId, workspaceId), eq(members.role, "owner")))
    .limit(1);
  return owner?.userId ?? null;
}
