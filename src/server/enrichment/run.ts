import "server-only";
import * as Sentry from "@sentry/nextjs";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { businessContacts, businesses } from "@/db/schema";
import { contactsChecked } from "@/lib/contacts/freshness";
import type { ListingContacts } from "@/lib/contacts/build";
import type { StepRunner } from "@/server/discovery/pipeline";
import { refundUnreachableLeads } from "@/server/credits/unreachable";
import { rescoreBusinessLeads } from "@/server/leads/rescore";
import { getStorage } from "@/server/storage";
import { saveBusinessContacts } from "./store";
import { hasDirectContact, runContactWaterfall, type WaterfallDeps, type WaterfallStep } from "./waterfall";

const LISTING_NAMES: Record<string, string> = {
  context_dev: "Google Maps",
  osm: "OpenStreetMap",
  google_places: "Google Places",
  manual: "Added by hand",
};

const decoder = new TextDecoder();

/** A paid contact lookup that failed: logged and sent to Sentry, never dropped silently. */
function reportLookupError(businessId: string) {
  return (step: WaterfallStep, error: unknown) => {
    console.warn(`Contact lookup "${step}" failed for ${businessId}:`, error);
    Sentry.captureException(error, { tags: { area: "contacts", step }, extra: { businessId } });
  };
}

/**
 * Finds and saves a business's public contacts with the contact waterfall
 * (its listing and website, then its Maps listing and directory listings
 * while nothing reachable is known), then rescores its leads. After a scan
 * it reads the home page the scan stored; without one it downloads the home
 * page itself, if there is a website. Skipped while the last search still
 * stands (see contactsChecked). Never fails the caller: contacts are extra.
 */
export async function enrichBusiness(
  input: { businessId: string; homepage: { url: string; key: string | null } | null },
  deps: Omit<WaterfallDeps, "step" | "lookupMaps" | "searchDirectories"> &
    Partial<Pick<WaterfallDeps, "lookupMaps" | "searchDirectories">> & { step: StepRunner; now?: () => Date },
): Promise<{ contacts: number; reachable: boolean } | null> {
  const business = await deps.step("contacts-load", async () => {
    const [row] = await db
      .select({
        name: businesses.name,
        address: businesses.address,
        city: businesses.city,
        countryCode: businesses.countryCode,
        latitude: businesses.latitude,
        longitude: businesses.longitude,
        website: businesses.website,
        domain: businesses.domain,
        phone: businesses.phone,
        email: businesses.email,
        socials: businesses.socials,
        source: businesses.source,
        enrichedAt: businesses.enrichedAt,
        savedDirect: sql<boolean>`exists (select 1 from ${businessContacts} where ${businessContacts.businessId} = ${businesses.id}
          and ${businessContacts.kind} in ('email', 'phone', 'whatsapp'))`,
      })
      .from(businesses)
      .where(eq(businesses.id, input.businessId))
      .limit(1);
    return row ? { ...row, enrichedAt: row.enrichedAt?.toISOString() ?? null } : null;
  });
  if (!business) return null;
  const now = deps.now?.() ?? new Date();
  // Fresh results are shared for 14 days; one with no email or phone is looked at again after 3, or
  // straight away when a scan brings the rendered home page, which may show what a plain download missed.
  const hasDirect = Boolean(business.phone || business.email || business.savedDirect);
  if (contactsChecked(business.enrichedAt, hasDirect, now) && (hasDirect || !input.homepage?.key)) return null;

  // Read outside a step: page HTML is too large to keep in the job's step history.
  const stored = input.homepage?.key ? await getStorage().get(input.homepage.key).catch(() => null) : null;
  const homepage = stored && input.homepage ? { url: input.homepage.url, html: decoder.decode(stored.body) } : null;
  const listing: ListingContacts = {
    name: LISTING_NAMES[business.source] ?? "Listing",
    phone: business.phone,
    email: business.email,
    socials: business.socials ?? [],
  };

  const { contacts, reachable, failed } = await runContactWaterfall(
    {
      business: {
        name: business.name,
        address: business.address,
        city: business.city,
        countryCode: business.countryCode,
        latitude: business.latitude,
        longitude: business.longitude,
        domain: business.domain,
        website: business.website,
        listing,
      },
      homepage,
    },
    {
      ...deps,
      lookupMaps: deps.lookupMaps ?? null,
      searchDirectories: deps.searchDirectories ?? null,
      onError: deps.onError ?? reportLookupError(input.businessId),
    },
  );
  // A failed lookup that might have found a phone: keep what was found, but don't call the search done.
  const complete = failed.length === 0 || hasDirectContact(contacts);
  await deps.step("contacts-save", () => saveBusinessContacts(input.businessId, contacts, { complete }));
  // An email or phone changes how reachable the business is, which counts toward its leads' scores.
  await deps.step("contacts-rescore", async () => (await rescoreBusinessLeads([input.businessId])).size);
  // A lead that turns out to have no way in gets its credit back.
  if (!reachable && complete) await deps.step("contacts-refund", () => refundUnreachableLeads(input.businessId));
  return { contacts: contacts.length, reachable };
}
