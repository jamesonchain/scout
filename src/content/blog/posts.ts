export type BlogPost = {
  slug: string;
  title: string;
  description: string;
  /** ISO date, YYYY-MM-DD. */
  publishedAt: string;
  readingMinutes: number;
};

/**
 * Blog posts, newest first. Each slug has a matching .mdx file in this
 * folder; the test checks they stay in step.
 */
export const POSTS: readonly BlogPost[] = [
  {
    slug: "cold-email-to-local-businesses",
    title: "How to write a cold email a local business owner will read",
    description:
      "One real problem, proof they can check, and a small ask. A walk through a real Scout draft, line by line, plus how to follow up without being a pest.",
    publishedAt: "2026-12-23",
    readingMinutes: 6,
  },
  {
    slug: "how-the-opportunity-score-works",
    title: "How the Opportunity Score works",
    description:
      "The exact maths behind Scout's 0 to 100 score: nine categories, their weights, how issues cost points, and why a strong site scores low.",
    publishedAt: "2026-12-23",
    readingMinutes: 5,
  },
  {
    slug: "find-local-businesses-that-need-a-website",
    title: "How to spot a local business that needs a new website",
    description:
      "The signs that a site is costing its owner customers, which ones a business owner will care about, and how to decide who to pitch first.",
    publishedAt: "2026-12-22",
    readingMinutes: 6,
  },
];

export function getPost(slug: string): BlogPost | undefined {
  return POSTS.find((post) => post.slug === slug);
}
