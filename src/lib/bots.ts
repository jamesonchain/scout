/**
 * User agents of crawlers, link unfurlers and email security scanners.
 * These open report links without a person reading them, so their visits
 * must not count as views or trigger "opened" emails.
 */
const BOT_PATTERN =
  /bot|crawl|spider|slurp|preview|fetch|scan|monitor|headless|lighthouse|pagespeed|facebookexternalhit|embedly|whatsapp|telegram|discord|slack|skype|outlook|microsoft office|proofpoint|mimecast|barracuda|curl|wget|python|axios|node-fetch|go-http|java\//i;

export function isLikelyBot(userAgent: string | null | undefined): boolean {
  if (!userAgent || userAgent.trim().length < 10) return true;
  return BOT_PATTERN.test(userAgent);
}
