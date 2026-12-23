/** Help center articles. Each slug has its own page folder under src/app/(site)/help. */
export type HelpArticle = {
  slug: string;
  title: string;
  description: string;
  category: "Outreach" | "Reports" | "Leads" | "Billing";
  /** ISO date the article was last checked. */
  updated: string;
};

export const HELP_ARTICLES: HelpArticle[] = [
  {
    slug: "cold-email",
    title: "Cold email rules",
    description: "What the law expects when you email a business you haven't worked with, and how to stay well clear of spam.",
    category: "Outreach",
    updated: "2026-12-22",
  },
  {
    slug: "credits",
    title: "How credits work",
    description: "What uses a credit, what is free, and how plans, top ups and refunds change your balance.",
    category: "Billing",
    updated: "2026-12-23",
  },
  {
    slug: "reports",
    title: "Sharing audit reports",
    description: "Create a report for a lead, share the link or PDF, see when it is opened, and put your own name on it.",
    category: "Reports",
    updated: "2026-12-23",
  },
];

export function getHelpArticle(slug: string): HelpArticle | undefined {
  return HELP_ARTICLES.find((a) => a.slug === slug);
}
