import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { members } from "@/db/schema/members";
import { searches } from "@/db/schema/searches";
import type { SearchSnapshot } from "@/lib/search-progress";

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

/**
 * Progress of a search for a user who is an active member of its workspace;
 * null otherwise, so other workspaces' ids reveal nothing.
 */
export async function getSearchSnapshotForUser(userId: string, searchId: string): Promise<SearchSnapshot | null> {
  const [row] = await db
    .select({
      status: searches.status,
      progress: searches.progress,
      message: searches.progressMessage,
      resultCount: searches.resultCount,
      error: searches.error,
    })
    .from(searches)
    .innerJoin(
      members,
      and(eq(members.workspaceId, searches.workspaceId), eq(members.userId, userId), eq(members.status, "active")),
    )
    .where(eq(searches.id, searchId))
    .limit(1);
  return row ?? null;
}
