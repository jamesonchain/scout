import { buildContacts, type ContactDraft, type ListingContacts } from "@/lib/contacts/build";
import { emailDomain } from "@/lib/contacts/email";
import { extractPageContacts, type PageContacts } from "@/lib/contacts/extract";
import type { StepRunner } from "@/server/discovery/pipeline";
import { checkMxForDomains, type MxResolver } from "./mx";

/** Contacts are refreshed after this long, like scans. */
export { CONTACTS_TTL_MS as ENRICH_TTL_MS } from "@/lib/contacts/freshness";
/** Pages read beyond the home page: the best contact, team or about pages it links to. */
export const MAX_EXTRA_PAGES = 2;

export type EnrichDeps = {
  step: StepRunner;
  /** A plain download; free, so it is tried first. */
  fetchHtml: (url: string) => Promise<{ html: string; finalUrl: string } | null>;
  /** A rendered scrape for pages the plain download cannot read; null when Context.dev is not set up. */
  scrapeHtml: ((url: string) => Promise<{ html: string; finalUrl: string; credits: number }>) | null;
  isPublicHost: (host: string) => Promise<boolean>;
  onCost: (operation: string, credits: number) => Promise<void>;
  resolveMx?: MxResolver;
};

const sameSite = (a: string, b: string) => a.replace(/^www\./, "") === b.replace(/^www\./, "");

/**
 * Finds a business's public contacts: from the home page Scout already
 * loaded, up to two more same-site pages it links to (contact, team, about),
 * and its public listing. Only public pages on the business's own site are
 * read, never anything behind a login. Each extra page is its own step, so a
 * retry never pays twice; one that fails is skipped.
 */
export async function enrichContacts(
  input: { siteDomain: string | null; homepage: { url: string; html: string } | null; listing: ListingContacts | null },
  deps: EnrichDeps,
): Promise<ContactDraft[]> {
  const pages: { url: string; contacts: PageContacts }[] = [];
  if (input.homepage) {
    const home = { url: input.homepage.url, contacts: extractPageContacts(input.homepage.html, input.homepage.url) };
    pages.push(home);
    const host = new URL(home.url).hostname;
    const extra = home.contacts.candidates.filter((url) => sameSite(new URL(url).hostname, host)).slice(0, MAX_EXTRA_PAGES);
    for (const [index, url] of extra.entries()) {
      const html = await deps.step(`contacts-page-${index}`, async () => {
        if (!(await deps.isPublicHost(new URL(url).hostname))) return null;
        try {
          const plain = await deps.fetchHtml(url);
          if (plain && /<a\s/i.test(plain.html)) return plain;
        } catch {
          // Fall through to the rendered scrape.
        }
        if (!deps.scrapeHtml) return null;
        try {
          const scraped = await deps.scrapeHtml(url);
          await deps.onCost("contacts_scrape", scraped.credits);
          return { html: scraped.html, finalUrl: scraped.finalUrl };
        } catch {
          return null;
        }
      });
      if (html && sameSite(new URL(html.finalUrl).hostname, host)) {
        pages.push({ url: html.finalUrl, contacts: extractPageContacts(html.html, html.finalUrl) });
      }
    }
  }

  const domains = [
    ...pages.flatMap((p) => p.contacts.emails.map((e) => emailDomain(e.value))),
    ...(input.listing?.email ? [emailDomain(input.listing.email)] : []),
  ];
  const mx = await deps.step("contacts-mx", async () => [...(await checkMxForDomains(domains, deps.resolveMx))]);
  return buildContacts({ siteDomain: input.siteDomain, pages, listing: input.listing, mx: new Map(mx) });
}
