import { parse } from "tldts";

/**
 * Normalizes a website URL or bare host to its registrable domain:
 * "https://www.Smith-Plumbing.co.uk/contact" → "smith-plumbing.co.uk".
 * Returns null for anything that is not a public web domain (IPs, localhost,
 * mailto links, garbage).
 */
export function normalizeDomain(input: string | null | undefined): string | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (!trimmed || /^(mailto|tel|javascript):/i.test(trimmed)) return null;

  const withScheme = /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const result = parse(withScheme);
  if (result.isIp || !result.domain || !result.isIcann) return null;
  return result.domain.toLowerCase();
}

/**
 * Turns a listed website into a canonical https URL on its original host,
 * dropping tracking parameters and fragments. Returns null if invalid.
 */
export function normalizeWebsite(input: string | null | undefined): string | null {
  if (!input || !normalizeDomain(input)) return null;
  const trimmed = input.trim();
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(withScheme);
    url.hash = "";
    for (const key of [...url.searchParams.keys()]) {
      if (/^(utm_|gclid|fbclid|mc_|ref$)/i.test(key)) url.searchParams.delete(key);
    }
    url.hostname = url.hostname.toLowerCase();
    const href = url.toString();
    return url.pathname === "/" && !url.search ? href.replace(/\/$/, "") : href;
  } catch {
    return null;
  }
}

/**
 * What a scan runs on: the business's domain and a canonical URL for its
 * website, or null when there is nothing Scout can scan. The one rule for
 * every surface, so a Scan button only shows where a scan can start. A
 * stored domain wins; without one, it is worked out from the website.
 */
export function scanTarget(business: { domain: string | null; website: string | null }): { domain: string; url: string } | null {
  const url = normalizeWebsite(business.website);
  if (!url) return null;
  const domain = business.domain ?? normalizeDomain(url);
  return domain ? { domain, url } : null;
}
