import "server-only";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  brandKits,
  businessContacts,
  businesses,
  leadEvents,
  leads,
  scans,
  searchResults,
  searches,
  users,
} from "@/db/schema";
import { collectContacts, type SavedContact } from "@/lib/leads/contacts";
import { reachChannels, reachStatus } from "@/lib/leads/reach";
import type { LeadRow } from "@/lib/leads/types";
import { isRelevantToNiche } from "@/server/discovery/relevance";
import { listBusinessContacts } from "@/server/enrichment/store";

/** The business's saved contacts, as the lead page reads them. */
const savedContacts = sql<SavedContact[]>`(select coalesce(json_agg(json_build_object(
  'kind', ${businessContacts.kind}, 'value', ${businessContacts.value}, 'label', ${businessContacts.label},
  'source', ${businessContacts.source}, 'sourceUrl', ${businessContacts.sourceUrl},
  'confidence', ${businessContacts.confidence}, 'emailKind', ${businessContacts.emailKind})), '[]'::json)
  from ${businessContacts} where ${businessContacts.businessId} = ${businesses.id})`;

/** The contact links the latest scan read from the home page, without the rest of its signals. */
const siteLinks = sql<{ phoneLinks: string[] | null; emailLinks: string[] | null; socials: { type: string; url: string }[] | null } | null>`
  case when ${scans.signals} -> 'html' is null or jsonb_typeof(${scans.signals} -> 'html') <> 'object' then null
  else jsonb_build_object('phoneLinks', ${scans.signals} -> 'html' -> 'phoneLinks', 'emailLinks', ${scans.signals} -> 'html' -> 'emailLinks',
    'socials', ${scans.signals} -> 'html' -> 'socials') end`;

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
      countryCode: businesses.countryCode,
      distanceKm: searchResults.distanceKm,
      via: searchResults.via,
      categories: sql<unknown>`${businesses.raw} -> 'categories'`,
      address: businesses.address,
      socials: businesses.socials,
      enrichedAt: businesses.enrichedAt,
      saved: savedContacts,
      site: siteLinks,
      brandSocials: brandKits.socials,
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
    .leftJoin(brandKits, eq(brandKits.businessId, businesses.id))
    .leftJoin(searches, eq(searches.id, leads.searchId))
    .leftJoin(searchResults, and(eq(searchResults.searchId, leads.searchId), eq(searchResults.leadId, leads.id)))
    .where(and(eq(leads.workspaceId, workspaceId), isNull(leads.archivedAt)))
    .orderBy(desc(leads.createdAt))
    .limit(LEADS_TABLE_LIMIT);

  return rows.map(({ niche, location, via, categories, createdAt, unlockedAt, address, socials, enrichedAt, saved, site, brandSocials, ...row }) => {
    // The same contacts, by the same rules, as the lead page: the badge and the table always agree.
    const contacts = collectContacts({
      business: { phone: row.phone, email: row.email, address, website: row.website, socials },
      site: site ? { phoneLinks: site.phoneLinks ?? [], emailLinks: site.emailLinks ?? [], socials: site.socials ?? [] } : null,
      brand: brandSocials ? { socials: brandSocials } : null,
      saved,
    });
    const reach = reachChannels(contacts, row.countryCode);
    return {
    ...row,
    hasEmail: reach.includes("email"),
    hasPhone: reach.includes("phone") || reach.includes("whatsapp"),
    hasSocial: contacts.some((c) => c.type === "social"),
    contactFound: reach.length > 0,
    reach,
    reachStatus: reachStatus(reach, enrichedAt !== null),
    searchLabel: niche && location ? `${niche} in ${location}` : null,
    createdAt: createdAt.toISOString(),
    unlocked: unlockedAt !== null,
    // Judged against the search that found the lead; added by hand or by OpenStreetMap tags, it always fits.
    offNiche:
      niche !== null && via !== null && !isRelevantToNiche({ name: row.name, category: row.category, via, raw: { categories } }, niche),
    };
  });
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

  const [scan, brandKit, events, contacts] = await Promise.all([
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
    listBusinessContacts(row.business.id),
  ]);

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
