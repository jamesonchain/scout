import "server-only";
import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { brandKits, businesses, leadEvents, leads, scans, searches, users } from "@/db/schema";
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

/** Everything the lead profile shows, or null when the lead is not in this workspace. */
export async function getLeadDetail(workspaceId: string, leadId: string) {
  const [row] = await db
    .select({ lead: leads, business: businesses, search: { id: searches.id, niche: searches.niche, location: searches.location } })
    .from(leads)
    .innerJoin(businesses, eq(businesses.id, leads.businessId))
    .leftJoin(searches, eq(searches.id, leads.searchId))
    .where(and(eq(leads.workspaceId, workspaceId), eq(leads.id, leadId)))
    .limit(1);
  if (!row) return null;

  const [scan, brandKit, events] = await Promise.all([
    row.lead.latestScanId
      ? db.query.scans.findFirst({
          where: eq(scans.id, row.lead.latestScanId),
          with: { issues: { orderBy: (i, { asc }) => [asc(i.sortOrder)] } },
        })
      : Promise.resolve(undefined),
    db.query.brandKits.findFirst({ where: eq(brandKits.businessId, row.business.id) }),
    db
      .select({
        id: leadEvents.id,
        type: leadEvents.type,
        data: leadEvents.data,
        createdAt: leadEvents.createdAt,
        actorName: users.name,
      })
      .from(leadEvents)
      .leftJoin(users, eq(users.id, leadEvents.actorId))
      .where(eq(leadEvents.leadId, leadId))
      .orderBy(desc(leadEvents.createdAt))
      .limit(50),
  ]);

  return {
    ...row,
    search: row.search?.id ? row.search : null,
    scan: scan ?? null,
    brandKit: brandKit ?? null,
    events,
  };
}

export type LeadDetail = NonNullable<Awaited<ReturnType<typeof getLeadDetail>>>;
