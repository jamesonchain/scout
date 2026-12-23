import { AUDIENCE_IDS } from "@/content/audiences";
import { POSTS } from "@/content/blog/posts";
import { SAMPLES } from "@/content/samples";

const KNOWN: Record<string, ReadonlySet<string>> = {
  blog: new Set(POSTS.map((post) => post.slug)),
  examples: new Set(SAMPLES.map((sample) => sample.slug)),
  for: new Set(AUDIENCE_IDS),
};

/**
 * True for a content page whose slug does not exist, such as /blog/nope.
 * The proxy answers these with a real 404 before rendering starts; once a
 * page streams, notFound() can only mark it noindex under a 200 status.
 * Nested paths (share images) and index pages are left alone.
 */
export function isUnknownContentPath(pathname: string): boolean {
  const match = /^\/(blog|examples|for)\/([^/]+)\/?$/.exec(pathname);
  if (!match) return false;
  return !KNOWN[match[1]!]!.has(decodeURIComponent(match[2]!));
}
