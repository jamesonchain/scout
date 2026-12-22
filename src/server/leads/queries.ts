import "server-only";
import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { businesses, leads, scans, searches } from "@/db/schema";
import type { LeadRow } from "@/lib/leads/types";

/** Most leads the table loads at once; filtering and sorting run in the browser. */
export const LEADS_TABLE_LIMIT = 2_000;

/** Every active lead in the workspace, newest first, for the leads table. */
export async function listLeads(workspaceId: string): Promise<LeadRow[]> {
  const rows = await db
    .select({
      id: leads.id,
      name: businesses.name,
      domain: businesses.domain,
      website: businesses.website,
      category: businesses.category,
      city: businesses.city,
      region: businesses.region,
      rating: businesses.rating,
      reviewCount: businesses.reviewCount,
      phone: businesses.phone,
      email: businesses.email,
      opportunityScore: leads.opportunityScore,
      scanStatus: scans.status,
      searchId: leads.searchId,
      niche: searches.niche,
      location: searches.location,
      createdAt: leads.createdAt,
      unlockedAt: leads.unlockedAt,
    })
    .from(leads)
    .innerJoin(businesses, eq(businesses.id, leads.businessId))
    .leftJoin(scans, eq(scans.id, leads.latestScanId))
    .leftJoin(searches, eq(searches.id, leads.searchId))
    .where(and(eq(leads.workspaceId, workspaceId), isNull(leads.archivedAt)))
    .orderBy(desc(leads.createdAt))
    .limit(LEADS_TABLE_LIMIT);

  return rows.map(({ niche, location, createdAt, unlockedAt, ...row }) => ({
    ...row,
    searchLabel: niche && location ? `${niche} in ${location}` : null,
    createdAt: createdAt.toISOString(),
    unlocked: unlockedAt !== null,
  }));
}
