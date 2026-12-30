import "server-only";
import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  brandKits,
  businesses,
  leadEvents,
  leads,
  scans,
  searchResults,
  searches,
  users,
} from "@/db/schema";
import type { LeadRow, LeadSearch } from "@/lib/leads/types";
import { chainBrand } from "@/lib/leads/chains";
import { scanTarget } from "@/lib/domain";
import { websiteHealth } from "@/lib/scores/website-health";
import { isRelevantToNiche } from "@/server/discovery/relevance";
import { listBusinessContacts } from "@/server/enrichment/store";
import { reachColumns, reachOf } from "./reach";

/** Most leads the table loads at once; filtering and sorting run in the browser. */
export const LEADS_TABLE_LIMIT = 2_000;

/** Every search in the workspace that found each lead, latest first. */
async function searchesByLead(workspaceId: string): Promise<Map<string, LeadSearch[]>> {
  const links = await db
    .select({
      leadId: searchResults.leadId,
      searchId: searches.id,
      niche: searches.niche,
      location: searches.location,
      searchedAt: searches.createdAt,
    })
    .from(searchResults)
    .innerJoin(searches, eq(searches.id, searchResults.searchId))
    .where(
      and(
        eq(searches.workspaceId, workspaceId),
        // Only the leads the table shows, worked out in the same query so it needn't wait for them.
        inArray(
          searchResults.leadId,
          db
            .select({ id: leads.id })
            .from(leads)
            .where(and(eq(leads.workspaceId, workspaceId), isNull(leads.archivedAt)))
            .orderBy(desc(leads.createdAt))
            .limit(LEADS_TABLE_LIMIT),
        ),
      ),
    )
    .orderBy(desc(searches.createdAt));
  const byLead = new Map<string, LeadSearch[]>();
  for (const { leadId, searchedAt, ...search } of links) {
    const list = byLead.get(leadId) ?? [];
    list.push({ ...search, searchedAt: searchedAt.toISOString() });
    byLead.set(leadId, list);
  }
  return byLead;
}

/** The Leads table's rows, newest first, before they're shaped for the page. */
function listLeadRows(workspaceId: string) {
  return db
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
      countryCode: businesses.countryCode,
      distanceKm: searchResults.distanceKm,
      via: searchResults.via,
      categories: sql<unknown>`${businesses.raw} -> 'categories'`,
      brand: sql<string | null>`${businesses.raw} ->> 'brand'`,
      contact: reachColumns,
      opportunityScore: leads.opportunityScore,
      scanStatus: scans.status,
      categoryScores: scans.categoryScores,
      searchId: leads.searchId,
      niche: searches.niche,
      location: searches.location,
      createdAt: leads.createdAt,
      unlockedAt: leads.unlockedAt,
    })
    .from(leads)
    .innerJoin(businesses, eq(businesses.id, leads.businessId))
    .leftJoin(scans, eq(scans.id, leads.latestScanId))
    .leftJoin(brandKits, eq(brandKits.businessId, businesses.id))
    .leftJoin(searches, eq(searches.id, leads.searchId))
    .leftJoin(searchResults, and(eq(searchResults.searchId, leads.searchId), eq(searchResults.leadId, leads.id)))
    .where(and(eq(leads.workspaceId, workspaceId), isNull(leads.archivedAt)))
    .orderBy(desc(leads.createdAt))
    .limit(LEADS_TABLE_LIMIT);
}

/** Every active lead in the workspace, newest first, for the leads table. Both reads go out together. */
export async function listLeads(workspaceId: string): Promise<LeadRow[]> {
  const [foundBy, rows] = await Promise.all([searchesByLead(workspaceId), listLeadRows(workspaceId)]);
  return rows.map(({ niche, location, via, categories, brand, createdAt, unlockedAt, contact, categoryScores, ...row }) => {
    const { reach, reachStatus, hasSocial, direct } = reachOf(contact);
    const locked = !row.website && unlockedAt === null;
    return {
    ...row,
    hasEmail: reach.includes("email"),
    hasPhone: reach.includes("phone") || reach.includes("whatsapp"),
    hasSocial,
    direct: locked ? { ...direct, whatsapp: null, whatsappLevel: "call_only", email: null } : direct,
    scannable: scanTarget(row) !== null,
    health: row.website && row.scanStatus === "completed" ? websiteHealth(categoryScores) : null,
    contactFound: reach.length > 0,
    reach,
    reachStatus,
    searchLabel: niche && location ? `${niche} in ${location}` : null,
    foundBy: foundBy.get(row.id) ?? [],
    createdAt: createdAt.toISOString(),
    unlocked: unlockedAt !== null,
    // Judged against the search that found the lead; added by hand or by OpenStreetMap tags, it always fits.
    offNiche:
      niche !== null && via !== null && !isRelevantToNiche({ name: row.name, category: row.category, via, raw: { categories } }, niche),
    chain: chainBrand({ name: row.name, domain: row.domain, city: row.city, brand }),
    };
  });
}

/** Everything the lead profile shows, or null when the lead is not in this workspace. */
export async function getLeadDetail(workspaceId: string, leadId: string) {
  // Every read goes out at once: the scan, brand kit and contacts find the
  // lead's business and scan in the same query, and anything read for a lead
  // outside this workspace is dropped below.
  const ownLead = and(eq(leads.workspaceId, workspaceId), eq(leads.id, leadId));
  const businessOfLead = db.select({ id: leads.businessId }).from(leads).where(ownLead);
  const scanOfLead = db.select({ id: leads.latestScanId }).from(leads).where(ownLead);
  const [[row], scan, brandKit, events, contacts] = await Promise.all([
    db
      .select({ lead: leads, business: businesses, search: { id: searches.id, niche: searches.niche, location: searches.location } })
      .from(leads)
      .innerJoin(businesses, eq(businesses.id, leads.businessId))
      .leftJoin(searches, eq(searches.id, leads.searchId))
      .where(ownLead)
      .limit(1),
    db.query.scans.findFirst({
      where: inArray(scans.id, scanOfLead),
      with: { issues: { orderBy: (i, { asc }) => [asc(i.sortOrder)] } },
    }),
    db.query.brandKits.findFirst({ where: inArray(brandKits.businessId, businessOfLead) }),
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
      .where(and(eq(leadEvents.leadId, leadId), eq(leadEvents.workspaceId, workspaceId)))
      .orderBy(desc(leadEvents.createdAt))
      .limit(50),
    listBusinessContacts(businessOfLead),
  ]);
  if (!row) return null;

  return {
    ...row,
    search: row.search?.id ? row.search : null,
    scan: scan ?? null,
    brandKit: brandKit ?? null,
    events,
    contacts,
  };
}

export type LeadDetail = NonNullable<Awaited<ReturnType<typeof getLeadDetail>>>;
