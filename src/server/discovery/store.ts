import "server-only";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { businesses } from "@/db/schema/businesses";
import { leadEvents } from "@/db/schema/lead-events";
import { leads } from "@/db/schema/leads";
import { noWebsiteOpportunity } from "@/server/scan/scoring/no-website";
import { searchResults } from "@/db/schema/search-results";
import { searches } from "@/db/schema/searches";
import { distanceKm } from "@/lib/geo";
import { businessFingerprint } from "./identity";
import type { DiscoveryResult } from "./pipeline";

/** `coalesce(excluded.col, businesses.col)`: fresh data wins, gaps keep old data. */
const fresh = (column: string) => sql.raw(`coalesce(excluded.${column}, "businesses"."${column}")`);

/** Adds one page's per-source counts to the totals so far. */
export function addCounts(
  before: Record<string, number> | null,
  page: Record<string, number>,
): Record<string, number> {
  const sum = { ...(before ?? {}) };
  for (const [key, value] of Object.entries(page)) sum[key] = (sum[key] ?? 0) + value;
  return sum;
}

/**
 * Saves a finished discovery run in one transaction:
 * 1. upserts every business into the global cache, by domain or, without a
 *    website, by fingerprint,
 * 2. creates a lead for each business the workspace does not have yet,
 * 3. links all found leads to the search in result order,
 * 4. marks the search completed with its counts.
 */
export async function saveDiscoveryResults(input: {
  searchId: string;
  workspaceId: string;
  actorId: string | null;
  result: DiscoveryResult;
  /** Results already saved by earlier pages; this page's ranks follow on. */
  rankOffset?: number;
}): Promise<{ resultCount: number; newLeadCount: number }> {
  const { searchId, workspaceId, actorId, result } = input;
  const rankOffset = input.rankOffset ?? 0;
  const found = result.businesses;

  return db.transaction(async (tx) => {
    // Each found business, by its position in `found`, maps to its row in the cache.
    const businessIdAt = new Map<number, string>();
    const values = found.map((b) => ({
      name: b.name,
      domain: b.domain,
      website: b.website,
      fingerprint: b.domain ? null : businessFingerprint(b),
      phone: b.phone,
      email: b.email,
      address: b.address,
      city: b.city,
      region: b.region,
      postalCode: b.postalCode,
      country: b.country,
      countryCode: b.countryCode ?? result.location.countryCode,
      latitude: b.latitude,
      longitude: b.longitude,
      category: b.category,
      rating: b.rating,
      reviewCount: b.reviewCount,
      socials: b.socials?.length ? b.socials : null,
      source: b.source,
      sourceId: b.sourceId,
      raw: b.raw,
    }));
    const refresh = {
      // Maps names are authoritative; otherwise keep a name unless it is just the domain.
      name: sql`case when excluded.raw ? 'placeId' or ${businesses.name} = ${businesses.domain} then excluded.name else ${businesses.name} end`,
      website: sql`coalesce(excluded.website, ${businesses.website})`,
      phone: fresh("phone"),
      email: fresh("email"),
      address: fresh("address"),
      city: fresh("city"),
      region: fresh("region"),
      postalCode: fresh("postal_code"),
      country: fresh("country"),
      countryCode: fresh("country_code"),
      latitude: fresh("latitude"),
      longitude: fresh("longitude"),
      category: fresh("category"),
      rating: fresh("rating"),
      reviewCount: fresh("review_count"),
      socials: fresh("socials"),
      raw: sql`coalesce(${businesses.raw}, '{}'::jsonb) || coalesce(excluded.raw, '{}'::jsonb)`,
      updatedAt: new Date(),
    };

    // A business first cached without a website (by fingerprint) that now
    // shows one becomes the website's row, so it is not cached twice.
    const upgrades = found.flatMap((b) => {
      const print = b.domain ? businessFingerprint(b) : null;
      return print ? [{ print, domain: b.domain!, website: b.website }] : [];
    });
    for (const upgrade of upgrades) {
      await tx
        .update(businesses)
        .set({ domain: upgrade.domain, website: upgrade.website, fingerprint: null, updatedAt: new Date() })
        .where(
          and(
            eq(businesses.fingerprint, upgrade.print),
            isNull(businesses.domain),
            sql`not exists (select 1 from ${businesses} b2 where b2.domain = ${upgrade.domain})`,
          ),
        );
    }

    const withDomain = values.flatMap((v, i) => (v.domain ? [{ v, i }] : []));
    if (withDomain.length > 0) {
      const rows = await tx
        .insert(businesses)
        .values(withDomain.map(({ v }) => v))
        .onConflictDoUpdate({ target: businesses.domain, set: refresh })
        .returning({ id: businesses.id, domain: businesses.domain });
      const byDomain = new Map(rows.map((r) => [r.domain!, r.id]));
      for (const { v, i } of withDomain) businessIdAt.set(i, byDomain.get(v.domain!)!);
    }

    // Without a website the fingerprint is the key; a business with no name or nothing to pin it to is skipped.
    const withPrint = values.flatMap((v, i) => (!v.domain && v.fingerprint ? [{ v, i }] : []));
    if (withPrint.length > 0) {
      const unique = [...new Map(withPrint.map((entry) => [entry.v.fingerprint!, entry])).values()];
      const rows = await tx
        .insert(businesses)
        .values(unique.map(({ v }) => v))
        .onConflictDoUpdate({ target: businesses.fingerprint, set: refresh })
        .returning({ id: businesses.id, fingerprint: businesses.fingerprint });
      const byPrint = new Map(rows.map((r) => [r.fingerprint!, r.id]));
      for (const { v, i } of withPrint) businessIdAt.set(i, byPrint.get(v.fingerprint!)!);
    }

    const ids = [...new Set(businessIdAt.values())];
    // There is nothing to scan without a website, so those leads are scored from the listing now.
    const noWebsiteScore = new Map<string, number>();
    values.forEach((v, i) => {
      const businessId = businessIdAt.get(i);
      if (v.domain || !businessId) return;
      noWebsiteScore.set(businessId, noWebsiteOpportunity({ reviewCount: v.reviewCount, hasSocial: Boolean(v.socials) }));
    });
    const created =
      ids.length > 0
        ? await tx
            .insert(leads)
            .values(
              ids.map((businessId) => ({
                workspaceId,
                businessId,
                searchId,
                opportunityScore: noWebsiteScore.get(businessId) ?? null,
              })),
            )
            .onConflictDoNothing({ target: [leads.workspaceId, leads.businessId] })
            .returning({ id: leads.id })
        : [];

    if (created.length > 0) {
      await tx.insert(leadEvents).values(
        created.map((lead) => ({ workspaceId, leadId: lead.id, actorId, type: "created" as const, data: { searchId } })),
      );
    }

    const workspaceLeads =
      ids.length > 0
        ? await tx
            .select({ id: leads.id, businessId: leads.businessId })
            .from(leads)
            .where(and(eq(leads.workspaceId, workspaceId), inArray(leads.businessId, ids)))
        : [];
    const leadByBusiness = new Map(workspaceLeads.map((l) => [l.businessId, l.id]));

    const links = found.flatMap((b, rank) => {
      const businessId = businessIdAt.get(rank);
      const leadId = businessId ? leadByBusiness.get(businessId) : undefined;
      if (!leadId) return [];
      const distance =
        b.latitude !== null && b.longitude !== null
          ? Math.round(distanceKm(result.location, { lat: b.latitude, lng: b.longitude }) * 10) / 10
          : null;
      return [{ searchId, leadId, rank: rankOffset + rank, distanceKm: distance, via: b.via }];
    });
    if (links.length > 0) {
      await tx.insert(searchResults).values(links).onConflictDoNothing();
    }

    const [previous] = await tx
      .select({ sourceCounts: searches.sourceCounts })
      .from(searches)
      .where(eq(searches.id, searchId))
      .limit(1);
    const [{ total }] = await tx
      .select({ total: sql<number>`count(*)::int` })
      .from(searchResults)
      .where(eq(searchResults.searchId, searchId));

    await tx
      .update(searches)
      .set({
        status: "completed",
        progress: 100,
        progressMessage: null,
        resultCount: total,
        // Counts add up across pages.
        sourceCounts: addCounts(previous?.sourceCounts ?? null, result.sourceCounts),
        latitude: result.location.lat,
        longitude: result.location.lng,
        countryCode: result.location.countryCode,
        area: result.area,
        tileKm: result.tileKm,
        tilesTotal: result.tilesTotal,
        tilesDone: result.tilesDone,
        error: null,
        completedAt: new Date(),
      })
      .where(eq(searches.id, searchId));

    return { resultCount: total, newLeadCount: created.length };
  });
}
