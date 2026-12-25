import { PROVIDER_TIME_LIMIT_MS } from "@/config/runtime";
import { distanceKm, type LatLng } from "@/lib/geo";
import type { ContactDraft } from "@/lib/contacts/build";
import { emailKind, isEmailSyntax } from "@/lib/contacts/email";
import { isPersonalProfile, looksLikePrivateEmail } from "@/lib/contacts/private";
import { socialProfile } from "@/lib/contacts/socials";
import { toInternational } from "@/lib/outreach/phone";
import { nameKey } from "@/server/discovery/identity";
import { googleMapsResultsSchema, googlePlaceSchema } from "@/server/discovery/normalize/google-maps";
import { ProviderError } from "@/server/discovery/providers/http";
import type { ContextDevClient } from "@/server/providers/context-dev";
import { creditsUsed } from "@/server/providers/credits";

/** A provider payload plus the Context.dev credits it cost. */
export type PaidResult = { data: unknown; credits: number };

/** What the contact lookups know about the business they look for. */
export type LookupBusiness = {
  name: string;
  address: string | null;
  city: string | null;
  countryCode: string | null;
  latitude: number | null;
  longitude: number | null;
};

/** Web results read for a directory lookup: 1 credit per 10. */
export const DIRECTORY_RESULTS = 10;
/** A Maps place this far from where the business is listed is another branch, or another business. */
const MAPS_MATCH_KM = 0.5;

/** "Clarke Kent Plumbing, 1408 W Ben White Blvd, Austin": the name and where it is, for a lookup. */
export function lookupQuery(business: LookupBusiness): string {
  return [business.name, business.address ?? business.city].filter(Boolean).join(", ");
}

/** The business's own Google Maps listing, read with the Context.dev `google-maps` parser. */
export async function fetchMapsPlace(client: ContextDevClient, business: LookupBusiness): Promise<PaidResult> {
  const center =
    business.latitude !== null && business.longitude !== null
      ? `/@${business.latitude.toFixed(6)},${business.longitude.toFixed(6)},16z`
      : "";
  const response = await client.web.scrape({
    url: `https://www.google.com/maps/search/${encodeURIComponent(lookupQuery(business))}${center}`,
    formats: { parse: true },
    parseParams: { type: "prebuilt", parser: "google-maps" },
    timeoutOpts: { milliseconds: PROVIDER_TIME_LIMIT_MS },
  });
  const credits = creditsUsed(response, 1);
  if (!response.parsed?.success) throw new ProviderError("context_dev", response.parsed?.message ?? "Google Maps lookup failed");
  return { data: response.parsed.data, credits };
}

/** Public web results for the business by name and place: directory listings, its own pages, its socials. */
export async function searchDirectories(client: ContextDevClient, business: LookupBusiness): Promise<PaidResult> {
  const where = business.city ?? business.address ?? "";
  const response = await client.search({ query: `"${business.name.trim()}" ${where}`.trim(), limit: DIRECTORY_RESULTS });
  return { data: response, credits: creditsUsed(response, Math.ceil(DIRECTORY_RESULTS / 10)) };
}

/**
 * Same business by name: equal name keys, or one holds the other when the
 * shorter is at least two words ("smile studio" in "smile studio austin"),
 * so a lone trade word like "plumbing" never matches.
 */
function sameName(a: string, b: string): boolean {
  const [shorter, longer] = [nameKey(a), nameKey(b)].sort((x, y) => x.length - y.length) as [string, string];
  if (shorter.length < 3) return false;
  return shorter === longer || (shorter.split(" ").length >= 2 && longer.includes(shorter));
}

const draft = (fields: Pick<ContactDraft, "kind" | "value" | "confidence" | "sourceUrl"> & Partial<ContactDraft>): ContactDraft => ({
  label: null,
  source: "listing",
  emailKind: null,
  mxValid: null,
  ...fields,
});

/**
 * Contacts from the business's own Maps listing: the place with the same
 * name, close to where it is listed when both have coordinates. Its phone,
 * and its website when that is really a Facebook or Instagram page. Pure.
 */
export function mapsContacts(data: unknown, business: LookupBusiness): ContactDraft[] {
  const parsed = googleMapsResultsSchema.safeParse(data);
  if (!parsed.success) return [];
  const here: LatLng | null =
    business.latitude !== null && business.longitude !== null ? { lat: business.latitude, lng: business.longitude } : null;
  const place = parsed.data.results
    .flatMap((raw) => {
      const item = googlePlaceSchema.safeParse(raw);
      return item.success ? [item.data] : [];
    })
    .find((p) => {
      if (!sameName(p.name, business.name)) return false;
      if (!here || p.latitude == null || p.longitude == null) return true;
      return distanceKm(here, { lat: p.latitude, lng: p.longitude }) <= MAPS_MATCH_KM;
    });
  if (!place) return [];

  const out: ContactDraft[] = [];
  if (place.google_phone) out.push(draft({ kind: "phone", value: place.google_phone, confidence: "high", sourceUrl: "Google Maps" }));
  const social = place.website ? socialProfile(place.website) : null;
  if (social && (social.type === "facebook" || social.type === "instagram")) {
    out.push(draft({ kind: "social", value: social.url, label: social.type, confidence: "high", sourceUrl: "Google Maps" }));
  }
  return out;
}

const searchResultsSchema = {
  parse(data: unknown): { title: string; url: string; description: string }[] {
    const results = (data as { results?: unknown })?.results;
    if (!Array.isArray(results)) return [];
    return results.flatMap((r) =>
      r && typeof r === "object" && typeof (r as { url?: unknown }).url === "string"
        ? [{ title: String((r as { title?: unknown }).title ?? ""), url: (r as { url: string }).url, description: String((r as { description?: unknown }).description ?? "") }]
        : [],
    );
  },
};

const PHONE_IN_TEXT = /\+?\(?\d[\d\s().-]{6,18}\d/g;
const EMAIL_IN_TEXT = /[\w.+-]+@[\w-]+(\.[\w-]+)+/g;

/**
 * Contacts from public directory listings and pages about the business:
 * only results whose title names it. A phone or email in the snippet, and
 * the result itself when it is the business's Facebook or Instagram page.
 * Personal profiles and addresses that look like a person's are left out.
 * Lower confidence than the business's own site or listing. Pure.
 */
export function directoryContacts(data: unknown, business: LookupBusiness): ContactDraft[] {
  const out: ContactDraft[] = [];
  for (const result of searchResultsSchema.parse(data)) {
    // "Contact Us Today | Clarke Kent Plumbing, Inc.": any part of the title may name it.
    if (!result.title.split(/\s[|–-]\s/).some((part) => sameName(part, business.name))) continue;
    const social = socialProfile(result.url);
    if (social && (social.type === "facebook" || social.type === "instagram") && !isPersonalProfile(social.url)) {
      out.push(draft({ kind: "social", value: social.url, label: social.type, confidence: "medium", sourceUrl: result.url }));
    }
    for (const match of result.description.matchAll(PHONE_IN_TEXT)) {
      // "Fax: 512-916-8856" is no way to reach anyone.
      const before = result.description.slice(Math.max(0, (match.index ?? 0) - 8), match.index);
      if (/fax\W*$/i.test(before) || !toInternational(match[0], business.countryCode)) continue;
      out.push(draft({ kind: "phone", value: match[0].trim(), confidence: "medium", sourceUrl: result.url }));
    }
    for (const match of result.description.match(EMAIL_IN_TEXT) ?? []) {
      const email = match.toLowerCase();
      if (isEmailSyntax(email) && !looksLikePrivateEmail(email, business.name)) {
        out.push(draft({ kind: "email", value: email, confidence: "low", sourceUrl: result.url, emailKind: emailKind(email) }));
      }
    }
  }
  return out;
}
