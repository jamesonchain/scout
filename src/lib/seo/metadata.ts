import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { absoluteUrl } from "./absolute-url";

export type PageMetadataInput = {
  title: string;
  description: string;
  /** Site path, such as "/pricing". Becomes the canonical URL. */
  path: string;
  /** Use the title as is, without the " · Scout" suffix. */
  absoluteTitle?: boolean;
  type?: "website" | "article";
  /** For articles: ISO publish date. */
  publishedTime?: string;
};

/**
 * Metadata for a public page: title, description, an absolute canonical URL
 * and matching Open Graph and Twitter tags. The share image comes from the
 * route's opengraph-image file.
 */
export function pageMetadata(input: PageMetadataInput): Metadata {
  const url = absoluteUrl(input.path);
  return {
    title: input.absoluteTitle ? { absolute: input.title } : input.title,
    description: input.description,
    alternates: { canonical: url },
    openGraph: {
      type: input.type ?? "website",
      url,
      title: input.title,
      description: input.description,
      siteName: siteConfig.name,
      locale: "en_US",
      ...(input.publishedTime ? { publishedTime: input.publishedTime } : {}),
    },
    twitter: { card: "summary_large_image", title: input.title, description: input.description },
  };
}
