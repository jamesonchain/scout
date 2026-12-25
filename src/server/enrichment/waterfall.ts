import type { ContactDraft, ListingContacts } from "@/lib/contacts/build";
import { type EnrichDeps, enrichContacts } from "./enrich";
import { directoryContacts, type LookupBusiness, mapsContacts, type PaidResult } from "./sources";

/**
 * Where Scout looks for a way to reach a business, in order. Free sources
 * first: the listing it came from and the business's own website. Then,
 * only while nothing reachable is known: its Google Maps listing, then
 * public directory listings. Its Facebook and Instagram pages count as a way
 * to reach it (by message) wherever they turn up, and a phone in
 * international form adds WhatsApp; neither needs a lookup of its own, and
 * Scout never reads anything behind a login.
 */
export const WATERFALL_STEPS = ["listing", "website", "maps", "directory"] as const;
export type WaterfallStep = (typeof WATERFALL_STEPS)[number];

export type WaterfallBusiness = LookupBusiness & {
  domain: string | null;
  website: string | null;
  listing: ListingContacts;
};

export type WaterfallDeps = EnrichDeps & {
  /** The business's Maps listing; null when Context.dev is not set up. */
  lookupMaps: ((business: LookupBusiness) => Promise<PaidResult>) | null;
  /** Directory results for the business; null when Context.dev is not set up. */
  searchDirectories: ((business: LookupBusiness) => Promise<PaidResult>) | null;
};

export type WaterfallResult = {
  contacts: ContactDraft[];
  /** The steps that ran, in order; the last one found the first reachable contact, if any did. */
  steps: WaterfallStep[];
  reachable: boolean;
};

/**
 * Whether a set of contacts includes a real channel: an email, a phone (7
 * digits or more, as the lead page shows them), WhatsApp, a contact form,
 * or an Instagram or Facebook page to message.
 */
export function hasReachableContact(contacts: ContactDraft[]): boolean {
  return contacts.some(
    (c) =>
      c.kind === "email" ||
      c.kind === "form" ||
      c.kind === "whatsapp" ||
      (c.kind === "phone" && c.value.replace(/\D/g, "").length >= 7) ||
      (c.kind === "social" && (c.label === "instagram" || c.label === "facebook")),
  );
}

const key = (c: ContactDraft) =>
  `${c.kind}:${c.kind === "phone" || c.kind === "whatsapp" ? c.value.replace(/\D/g, "").slice(-9) : c.value.toLowerCase()}`;

/** Adds contacts that aren't already known; the first sighting, from the more trusted source, wins. */
function merge(into: ContactDraft[], more: ContactDraft[]): ContactDraft[] {
  const seen = new Set(into.map(key));
  return [...into, ...more.filter((c) => !seen.has(key(c)) && seen.add(key(c)))];
}

/**
 * Runs the contact waterfall for one business and stops at the first step
 * that leaves it with a reachable contact. Every paid call is its own step,
 * so a retried job never pays twice, and reports its cost with the step's
 * name (contacts_maps, contacts_directory). A step that fails is skipped.
 */
export async function runContactWaterfall(
  input: { business: WaterfallBusiness; homepage: { url: string; html: string } | null },
  deps: WaterfallDeps,
): Promise<WaterfallResult> {
  const { business } = input;
  const steps: WaterfallStep[] = ["listing"];

  // Free: the home page (from the scan, or a plain download), up to two more of its pages, and the listing.
  let homepage = input.homepage;
  if (!homepage && business.website) {
    steps.push("website");
    homepage = await deps.step("contacts-home", async () => {
      try {
        const host = new URL(business.website!).hostname;
        if (!(await deps.isPublicHost(host))) return null;
        const page = await deps.fetchHtml(business.website!);
        return page ? { url: page.finalUrl, html: page.html } : null;
      } catch {
        return null;
      }
    });
  } else if (homepage) {
    steps.push("website");
  }
  // Page HTML stays out of step history; it is read again on a retry, which is free.
  let contacts = await enrichContacts({ siteDomain: business.domain, homepage, listing: business.listing }, deps);
  if (hasReachableContact(contacts)) return { contacts, steps, reachable: true };

  const paid: [WaterfallStep, WaterfallDeps["lookupMaps"], (data: unknown, b: LookupBusiness) => ContactDraft[]][] = [
    ["maps", deps.lookupMaps, mapsContacts],
    ["directory", deps.searchDirectories, directoryContacts],
  ];
  for (const [name, lookup, read] of paid) {
    if (!lookup) continue;
    steps.push(name);
    const found = await deps.step(`contacts-${name}`, async () => {
      try {
        const result = await lookup(business);
        await deps.onCost(`contacts_${name}`, result.credits);
        return read(result.data, business);
      } catch {
        return [];
      }
    });
    contacts = merge(contacts, found);
    if (hasReachableContact(contacts)) return { contacts, steps, reachable: true };
  }
  return { contacts, steps, reachable: false };
}
