import type { ContactDraft, ListingContacts } from "@/lib/contacts/build";
import { type EnrichDeps, enrichContacts } from "./enrich";
import { directoryContacts, type LookupBusiness, mapsContacts, type PaidResult } from "./sources";

/**
 * Where Scout looks for a way to reach a business, in order. Free sources
 * first: the listing it came from and the business's own website. Then,
 * only while no email or phone is known: its Google Maps listing, then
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
  /** Told about a paid lookup that failed, so it is never lost silently. */
  onError?: (step: WaterfallStep, error: unknown) => void;
};

export type WaterfallResult = {
  contacts: ContactDraft[];
  /** The steps that ran, in order; the last one found the first email or phone, if any did. */
  steps: WaterfallStep[];
  /** Paid steps that failed, so their lookups can be tried again. */
  failed: WaterfallStep[];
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

/**
 * Whether the contacts include a direct line: an email, a phone or
 * WhatsApp. A social page or a contact form is a way in, but the search
 * goes on past it for something better.
 */
export function hasDirectContact(contacts: ContactDraft[]): boolean {
  return contacts.some(
    (c) => c.kind === "email" || c.kind === "whatsapp" || (c.kind === "phone" && c.value.replace(/\D/g, "").length >= 7),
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
 * that leaves it with an email or phone; a social page alone doesn't stop
 * it. Every paid call is its own step, so a retried job never pays twice,
 * and reports its cost with the step's name (contacts_maps,
 * contacts_directory). A step that fails is reported and skipped.
 */
export async function runContactWaterfall(
  input: { business: WaterfallBusiness; homepage: { url: string; html: string } | null },
  deps: WaterfallDeps,
): Promise<WaterfallResult> {
  const { business } = input;
  const steps: WaterfallStep[] = ["listing"];
  const failed: WaterfallStep[] = [];
  const done = (contacts: ContactDraft[]): WaterfallResult => ({ contacts, steps, failed, reachable: hasReachableContact(contacts) });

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
  if (hasDirectContact(contacts)) return done(contacts);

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
        return { contacts: read(result.data, business), ok: true };
      } catch (error) {
        deps.onError?.(name, error);
        return { contacts: [] as ContactDraft[], ok: false };
      }
    });
    if (!found.ok) failed.push(name);
    contacts = merge(contacts, found.contacts);
    if (hasDirectContact(contacts)) return done(contacts);
  }
  return done(contacts);
}
