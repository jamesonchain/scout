import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { businesses } from "@/db/schema";
import type { ListingContacts } from "@/lib/contacts/build";
import type { StepRunner } from "@/server/discovery/pipeline";
import { rescoreBusinessLeads } from "@/server/leads/rescore";
import { getStorage } from "@/server/storage";
import { ENRICH_TTL_MS, type EnrichDeps, enrichContacts } from "./enrich";
import { saveBusinessContacts } from "./store";

const LISTING_NAMES: Record<string, string> = {
  context_dev: "Google Maps",
  osm: "OpenStreetMap",
  google_places: "Google Places",
  manual: "Added by hand",
};

const decoder = new TextDecoder();

/**
 * Finds and saves a business's public contacts after a scan, reading the
 * home page the scan already stored, then rescores its leads. Skipped when another workspace's run
 * found them in the last 14 days. Never fails the scan: contacts are extra.
 */
export async function enrichBusiness(
  input: { businessId: string; homepage: { url: string; key: string | null } | null },
  deps: Omit<EnrichDeps, "step"> & { step: StepRunner; now?: () => Date },
): Promise<{ contacts: number } | null> {
  const business = await deps.step("contacts-load", async () => {
    const [row] = await db
      .select({
        domain: businesses.domain,
        phone: businesses.phone,
        email: businesses.email,
        socials: businesses.socials,
        source: businesses.source,
        enrichedAt: businesses.enrichedAt,
      })
      .from(businesses)
      .where(eq(businesses.id, input.businessId))
      .limit(1);
    return row ? { ...row, enrichedAt: row.enrichedAt?.toISOString() ?? null } : null;
  });
  if (!business) return null;
  const now = deps.now?.() ?? new Date();
  if (business.enrichedAt && now.getTime() - new Date(business.enrichedAt).getTime() < ENRICH_TTL_MS) return null;

  // Read outside a step: page HTML is too large to keep in the job's step history.
  const stored = input.homepage?.key ? await getStorage().get(input.homepage.key).catch(() => null) : null;
  const homepage = stored && input.homepage ? { url: input.homepage.url, html: decoder.decode(stored.body) } : null;
  const listing: ListingContacts = {
    name: LISTING_NAMES[business.source] ?? "Listing",
    phone: business.phone,
    email: business.email,
    socials: business.socials ?? [],
  };

  const contacts = await enrichContacts({ siteDomain: business.domain, homepage, listing }, deps);
  await deps.step("contacts-save", () => saveBusinessContacts(input.businessId, contacts));
  // An email or phone changes how reachable the business is, which counts toward its leads' scores.
  await deps.step("contacts-rescore", async () => (await rescoreBusinessLeads([input.businessId])).size);
  return { contacts: contacts.length };
}
