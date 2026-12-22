import "server-only";
import { and, count, eq, gte, inArray } from "drizzle-orm";
import { SEARCH_LIMITS } from "@/config/search";
import { db } from "@/db";
import { searches } from "@/db/schema/searches";

/** Why a new search cannot start, or null when it can. */
export async function searchLimitReason(workspaceId: string): Promise<string | null> {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [[active], [today]] = await Promise.all([
    db
      .select({ n: count() })
      .from(searches)
      .where(and(eq(searches.workspaceId, workspaceId), inArray(searches.status, ["queued", "running"]))),
    db
      .select({ n: count() })
      .from(searches)
      .where(and(eq(searches.workspaceId, workspaceId), gte(searches.createdAt, since))),
  ]);

  if ((active?.n ?? 0) >= SEARCH_LIMITS.activePerWorkspace) {
    return `You have ${SEARCH_LIMITS.activePerWorkspace} searches running. Wait for one to finish, then try again.`;
  }
  if ((today?.n ?? 0) >= SEARCH_LIMITS.perDay) {
    return `You've reached ${SEARCH_LIMITS.perDay} searches in 24 hours. Try again tomorrow.`;
  }
  return null;
}
