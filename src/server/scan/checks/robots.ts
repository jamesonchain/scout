/**
 * Reads robots.txt the way well behaved crawlers do: the group for Scout's
 * own name if there is one, else the "*" group; the longest matching Allow
 * or Disallow rule wins, with "*" and "$" in patterns; and the Crawl-delay.
 */

/** The name Scout's scanner gives in its user agent (ScoutScan/1.0). */
export const ROBOTS_AGENT = "scoutscan";

export type RobotsRules = {
  /** True when Scout may read this path (with its query). */
  allows: (pathWithQuery: string) => boolean;
  /** Seconds to wait between requests, when the site asks. */
  crawlDelay: number | null;
};

type Rule = { allow: boolean; pattern: string };

export const ALLOW_ALL: RobotsRules = { allows: () => true, crawlDelay: null };

function matches(pattern: string, path: string): boolean {
  const anchored = pattern.endsWith("$");
  const body = anchored ? pattern.slice(0, -1) : pattern;
  const source = body
    .split("*")
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
    .join(".*");
  return new RegExp(`^${source}${anchored ? "$" : ""}`).test(path);
}

export function parseRobots(text: string): RobotsRules {
  const groups: { agents: string[]; rules: Rule[]; delay: number | null }[] = [];
  let current: (typeof groups)[number] | null = null;
  let lastWasAgent = false;

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, "").trim();
    const colon = line.indexOf(":");
    if (colon < 1) continue;
    const field = line.slice(0, colon).trim().toLowerCase();
    const value = line.slice(colon + 1).trim();
    if (field === "user-agent") {
      if (!current || !lastWasAgent) {
        current = { agents: [], rules: [], delay: null };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if (!current) continue;
    if (field === "allow" || field === "disallow") {
      // An empty Disallow allows everything.
      if (value) current.rules.push({ allow: field === "allow", pattern: value });
    } else if (field === "crawl-delay") {
      const delay = Number.parseFloat(value);
      if (Number.isFinite(delay) && delay >= 0) current.delay = delay;
    }
  }

  const own = groups.filter((g) => g.agents.some((a) => a !== "*" && ROBOTS_AGENT.includes(a)));
  const chosen = own.length > 0 ? own : groups.filter((g) => g.agents.includes("*"));
  const rules = chosen.flatMap((g) => g.rules);
  const delays = chosen.map((g) => g.delay).filter((d): d is number => d !== null);

  return {
    allows(path) {
      let best: Rule | null = null;
      for (const rule of rules) {
        if (!matches(rule.pattern, path)) continue;
        // The longest rule wins; on a tie, Allow does.
        if (!best || rule.pattern.length > best.pattern.length || (rule.pattern.length === best.pattern.length && rule.allow)) best = rule;
      }
      return best ? best.allow : true;
    },
    crawlDelay: delays.length > 0 ? Math.max(...delays) : null,
  };
}

const ROBOTS_TIMEOUT_MS = 10_000;
const MAX_ROBOTS_BYTES = 500_000;

/** Downloads a site's robots.txt; null when it has none or it didn't load, which crawlers read as allowing everything. */
export async function fetchRobotsTxt(origin: string, fetchImpl: typeof fetch = fetch): Promise<string | null> {
  const response = await fetchImpl(new URL("/robots.txt", origin), {
    redirect: "follow",
    headers: { "user-agent": "Mozilla/5.0 (compatible; ScoutScan/1.0)", accept: "text/plain" },
    signal: AbortSignal.timeout(ROBOTS_TIMEOUT_MS),
  });
  if (!response.ok) {
    await response.body?.cancel().catch(() => undefined);
    return null;
  }
  const text = await response.text();
  return text.slice(0, MAX_ROBOTS_BYTES);
}
