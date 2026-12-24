import type { MetadataRoute } from "next";
import { routes } from "@/config/routes";
import { AUDIENCES } from "@/content/audiences";
import { POSTS } from "@/content/blog/posts";
import { CHANGELOG } from "@/content/changelog";
import { HELP_ARTICLES } from "@/content/help/articles";
import { SAMPLES } from "@/content/samples";
import { absoluteUrl } from "./absolute-url";

type Entry = MetadataRoute.Sitemap[number];

const page = (path: string, priority: number, lastModified?: string): Entry => ({
  url: absoluteUrl(path),
  priority,
  ...(lastModified ? { lastModified } : {}),
});

/**
 * Every public page, as absolute URLs on NEXT_PUBLIC_APP_URL. Dates come from
 * the content itself, so the sitemap only changes when the content does.
 */
export function sitemapEntries(): MetadataRoute.Sitemap {
  return [
    page(routes.home, 1),
    page(routes.pricing, 0.9),
    page(routes.features, 0.9),
    page(routes.howItWorks, 0.8),
    page(routes.examples, 0.8),
    ...SAMPLES.map((sample) => page(routes.example(sample.slug), 0.7, sample.auditedAt)),
    ...AUDIENCES.map((audience) => page(routes.forAudience(audience.id), 0.8)),
    page(routes.blog, 0.7, POSTS[0]?.publishedAt),
    ...POSTS.map((post) => page(routes.blogPost(post.slug), 0.6, post.publishedAt)),
    page(routes.changelog, 0.5, CHANGELOG[0]?.date),
    page(routes.help, 0.6),
    ...HELP_ARTICLES.map((article) => page(routes.helpArticle(article.slug), 0.5, article.updated)),
    page(routes.privacy, 0.3),
    page(routes.terms, 0.3),
    page(routes.refundPolicy, 0.3),
    page(routes.acceptableUse, 0.3),
  ];
}
