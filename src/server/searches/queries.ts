import "server-only";
import { and, asc, desc, eq, isNotNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { businesses } from "@/db/schema/businesses";
import { leads } from "@/db/schema/leads";
import { members } from "@/db/schema/members";
import { searchResults } from "@/db/schema/search-results";
import { scans } from "@/db/schema/scans";
import { searches } from "@/db/schema/searches";
import { brandKits } from "@/db/schema/brand-kits";
import { scanTarget } from "@/lib/domain";
import { chainBrand } from "@/lib/leads/chains";
import type { SearchSnapshot } from "@/lib/search-progress";
import { isRelevantToNiche } from "@/server/discovery/relevance";
import { reachColumns, reachOf } from "@/server/leads/reach";

/** One search, scoped to the workspace so ids from other workspaces 404. */
export async function getSearch(workspaceId: string, searchId: string) {
  const [search] = await db
    .select()
    .from(searches)
    .where(and(eq(searches.id, searchId), eq(searches.workspaceId, workspaceId)))
    .limit(1);
  return search ?? null;
}

/** True when this is the workspace's first search to complete, for its one time celebration. */
export async function isFirstCompletedSearch(workspaceId: string, searchId: string): Promise<boolean> {
  const [first] = await db
    .select({ id: searches.id })
    .from(searches)
    .where(and(eq(searches.workspaceId, workspaceId), eq(searches.status, "completed")))
    .orderBy(asc(searches.completedAt), asc(searches.createdAt))
    .limit(1);
  return first?.id === searchId;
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

/** Whether the workspace has ever created a search, regardless of its status. */
export async function hasWorkspaceSearches(workspaceId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: searches.id })
    .from(searches)
    .where(eq(searches.workspaceId, workspaceId))
    .limit(1);
  return Boolean(row);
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

/**
 * Businesses a search found, nearest first, scoped to the workspace. Each is
 * marked off niche when its main category doesn't fit the search's niche.
 */
export async function listSearchResults(workspaceId: string, searchId: string) {
  const rows = await db
    .select({
      niche: searches.niche,
      categories: sql<unknown>`${businesses.raw} -> 'categories'`,
      brand: sql<string | null>`${businesses.raw} ->> 'brand'`,
      leadId: leads.id,
      name: businesses.name,
      domain: businesses.domain,
      website: businesses.website,
      category: businesses.category,
      city: businesses.city,
      rating: businesses.rating,
      reviewCount: businesses.reviewCount,
      phone: businesses.phone,
      distanceKm: searchResults.distanceKm,
      via: searchResults.via,
      opportunityScore: leads.opportunityScore,
      unlocked: isNotNull(leads.unlockedAt).mapWith(Boolean),
      scanId: scans.id,
      scanStatus: scans.status,
      contact: reachColumns,
    })
    .from(searchResults)
    .innerJoin(leads, eq(leads.id, searchResults.leadId))
    .innerJoin(businesses, eq(businesses.id, leads.businessId))
    .innerJoin(searches, eq(searches.id, searchResults.searchId))
    .leftJoin(scans, eq(scans.id, leads.latestScanId))
    .leftJoin(brandKits, eq(brandKits.businessId, businesses.id))
    .where(and(eq(searchResults.searchId, searchId), eq(leads.workspaceId, workspaceId)))
    .orderBy(asc(searchResults.rank));
  return rows.map(({ niche, categories, brand, contact, ...row }) => ({
    ...row,
    ...reachOf(contact),
    scannable: scanTarget(row) !== null,
    offNiche: !isRelevantToNiche({ name: row.name, category: row.category, via: row.via, raw: { categories } }, niche),
    chain: chainBrand({ name: row.name, domain: row.domain, city: row.city, brand }),
  }));
}

export type SearchResultRow = Awaited<ReturnType<typeof listSearchResults>>[number];
