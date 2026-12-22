import { siteConfig } from "@/config/site";

/**
 * An absolute URL on Scout's own domain, from NEXT_PUBLIC_APP_URL. Canonical
 * tags, Open Graph images, the sitemap and schema markup all go through here,
 * so moving to the real domain is one environment change.
 */
export function absoluteUrl(path = "/", base: string = siteConfig.url): string {
  return new URL(path, base.endsWith("/") ? base : `${base}/`).toString().replace(/\/$/, "") || base;
}
