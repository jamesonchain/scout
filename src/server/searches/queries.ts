import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { searches } from "@/db/schema/searches";

/** One search, scoped to the workspace so ids from other workspaces 404. */
export async function getSearch(workspaceId: string, searchId: string) {
  const [search] = await db
    .select()
    .from(searches)
    .where(and(eq(searches.id, searchId), eq(searches.workspaceId, workspaceId)))
    .limit(1);
  return search ?? null;
}

/** Most recent searches for the workspace. */
export async function listRecentSearches(workspaceId: string, limit = 5) {
  return db
    .select()
    .from(searches)
    .where(eq(searches.workspaceId, workspaceId))
    .orderBy(desc(searches.createdAt))
    .limit(limit);
}
