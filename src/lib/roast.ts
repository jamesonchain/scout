import { healthTone } from "@/lib/scores/website-health";

/** Longest address the roast box accepts. */
export const MAX_ROAST_URL_LENGTH = 200;

/**
 * The homepage to roast from what a visitor typed: "example.com",
 * "www.example.com/about" or a full URL. Adds https:// when missing and keeps
 * only the origin, since the roast checks the homepage. Null for anything
 * that isn't a public web address (no dot, an IP, a port, a login in it).
 */
export function normalizeRoastUrl(input: string): string | null {
  const text = input.trim();
  if (!text || text.length > MAX_ROAST_URL_LENGTH || /\s/.test(text)) return null;
  let url: URL;
  try {
    url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.username || url.password || url.port) return null;
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (!/^[a-z\d-]+(\.[a-z\d-]+)*\.[a-z][a-z\d-]+$/.test(host)) return null;
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) {
    return null;
  }
  return `${url.protocol}//${host}/`;
}

/** One playful, honest line for a roast result, from the website health. */
export function roastVerdict(health: number): string {
  const tone = healthTone(health);
  if (tone === "poor") return "Ouch. Visitors are leaving before they ever call.";
  if (tone === "fair") return "Not bad, but customers are slipping through the cracks.";
  return "Solid site. A few fixes would still win more customers.";
}

/** What the roast endpoint answers. */
export type RoastResponse = {
  host: string;
  health: number;
  /** Whether a phone speed test ran; without it the result reads the page only. */
  speedTested: boolean;
  issues: { title: string; description: string }[];
};
