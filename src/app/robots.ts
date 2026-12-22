import type { MetadataRoute } from "next";
import { PROTECTED_PREFIXES } from "@/config/routes";
import { absoluteUrl } from "@/lib/seo/absolute-url";

/** Marketing pages are open to crawlers; the app, APIs and private links are not. */
export const PRIVATE_PATHS = [...PROTECTED_PREFIXES.map((p) => `${p}/`), "/api/", "/r/", "/p/", "/invite/", "/login"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: PRIVATE_PATHS }],
    sitemap: absoluteUrl("/sitemap.xml"),
    host: absoluteUrl("/"),
  };
}
