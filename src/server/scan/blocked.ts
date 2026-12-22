import type { LinkCheckResult, PageSpeedResult, SecurityResult } from "./types";

/** Fewer links than this can all fail by chance; more than this all failing means we were blocked. */
const MIN_LINKS_FOR_BLOCK = 3;

/** PageSpeed loaded an error page, often a bot wall: its numbers describe the wall, not the site. */
export function pageSpeedSawErrorPage(result: PageSpeedResult | null): boolean {
  return Boolean(result?.failedAudits.some((audit) => audit.id === "http-status-code"));
}

/** Every sampled link failed: almost always our checker being turned away, not a site of dead links. */
export function linksLookBlocked(result: LinkCheckResult | null): boolean {
  return Boolean(result && result.checked >= MIN_LINKS_FOR_BLOCK && result.broken.length === result.checked);
}

/** Our HTTPS check failed although a real browser loaded the page over HTTPS. */
export function securityLooksBlocked(result: SecurityResult | null, renderedUrl: string | null): boolean {
  return Boolean(result && !result.https && renderedUrl?.startsWith("https:"));
}

type Measurements = {
  mobile: PageSpeedResult | null;
  desktop: PageSpeedResult | null;
  security: SecurityResult | null;
  links: LinkCheckResult | null;
};

/**
 * Some sites put bot protection in front of every request that is not a real
 * browser. When a browser did load the page, results that only measured the
 * protection are dropped, so the site is not blamed for errors, "noindex" or
 * dead links that visitors never see. With no page loaded, nothing is dropped.
 */
export function dropBlockedMeasurements(
  input: Measurements & { renderedUrl: string | null },
): Measurements & { warnings: string[] } {
  const { renderedUrl } = input;
  if (!renderedUrl) {
    return { mobile: input.mobile, desktop: input.desktop, security: input.security, links: input.links, warnings: [] };
  }
  const warnings: string[] = [];
  const keep = <T>(value: T | null, blocked: boolean, label: string): T | null => {
    if (!blocked) return value;
    warnings.push(`${label}: blocked by the site's bot protection, result ignored`);
    return null;
  };
  return {
    mobile: keep(input.mobile, pageSpeedSawErrorPage(input.mobile), "pagespeed mobile"),
    desktop: keep(input.desktop, pageSpeedSawErrorPage(input.desktop), "pagespeed desktop"),
    security: keep(input.security, securityLooksBlocked(input.security, renderedUrl), "security"),
    links: keep(input.links, linksLookBlocked(input.links), "links"),
    warnings,
  };
}
