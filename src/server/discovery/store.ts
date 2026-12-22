import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { businesses } from "@/db/schema/businesses";
import { leadEvents } from "@/db/schema/lead-events";
import { leads } from "@/db/schema/leads";
import { searchResults } from "@/db/schema/search-results";
import { searches } from "@/db/schema/searches";
import { distanceKm } from "@/lib/geo";
import type { DiscoveryResult } from "./pipeline";

/** `coalesce(excluded.col, businesses.col)`: fresh data wins, gaps keep old data. */
const fresh = (column: string) => sql.raw(`coalesce(excluded.${column}, "businesses"."${column}")`);

/**
 * Saves a finished discovery run in one transaction:
 * 1. upserts every business into the global cache by domain,
 * 2. creates a lead for each business the workspace does not have yet,
 * 3. links all found leads to the search in result order,
 * 4. marks the search completed with its counts.
 */
export async function saveDiscoveryResults(input: {
  searchId: string;
  workspaceId: string;
  actorId: string | null;
  result: DiscoveryResult;
}): Promise<{ resultCount: number; newLeadCount: number }> {
  const { searchId, workspaceId, actorId, result } = input;
  const found = result.businesses;

  return db.transaction(async (tx) => {
    let businessIds = new Map<string, string>();
    if (found.length > 0) {
      const rows = await tx
        .insert(businesses)
        .values(
          found.map((b) => ({
            name: b.name,
            domain: b.domain,
            website: b.website,
            phone: b.phone,
            email: b.email,
            address: b.address,
            city: b.city,
            region: b.region,
            postalCode: b.postalCode,
            country: b.country,
            latitude: b.latitude,
            longitude: b.longitude,
            category: b.category,
            rating: b.rating,
            reviewCount: b.reviewCount,
            source: b.source,
            sourceId: b.sourceId,
            raw: b.raw,
          })),
        )
        .onConflictDoUpdate({
          target: businesses.domain,
          set: {
            // Maps names are authoritative; otherwise keep a name unless it is just the domain.
            name: sql`case when excluded.raw ? 'placeId' or ${businesses.name} = ${businesses.domain} then excluded.name else ${businesses.name} end`,
            website: sql`excluded.website`,
            phone: fresh("phone"),
            email: fresh("email"),
            address: fresh("address"),
            city: fresh("city"),
            region: fresh("region"),
            postalCode: fresh("postal_code"),
            country: fresh("country"),
            latitude: fresh("latitude"),
            longitude: fresh("longitude"),
            category: fresh("category"),
            rating: fresh("rating"),
            reviewCount: fresh("review_count"),
            raw: sql`coalesce(${businesses.raw}, '{}'::jsonb) || coalesce(excluded.raw, '{}'::jsonb)`,
            updatedAt: new Date(),
          },
        })
        .returning({ id: businesses.id, domain: businesses.domain });
      businessIds = new Map(rows.map((r) => [r.domain!, r.id]));
    }

    const ids = [...businessIds.values()];
    const created =
      ids.length > 0
        ? await tx
            .insert(leads)
            .values(ids.map((businessId) => ({ workspaceId, businessId, searchId })))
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
      const businessId = businessIds.get(b.domain);
      const leadId = businessId ? leadByBusiness.get(businessId) : undefined;
      if (!leadId) return [];
      const distance =
        b.latitude !== null && b.longitude !== null
          ? Math.round(distanceKm(result.location, { lat: b.latitude, lng: b.longitude }) * 10) / 10
          : null;
      return [{ searchId, leadId, rank, distanceKm: distance, via: b.via }];
    });
    if (links.length > 0) {
      await tx.insert(searchResults).values(links).onConflictDoNothing();
    }

    await tx
      .update(searches)
      .set({
        status: "completed",
        progress: 100,
        progressMessage: null,
        resultCount: links.length,
        sourceCounts: result.sourceCounts,
        latitude: result.location.lat,
        longitude: result.location.lng,
        error: null,
        completedAt: new Date(),
      })
      .where(eq(searches.id, searchId));

    return { resultCount: links.length, newLeadCount: created.length };
  });
}
