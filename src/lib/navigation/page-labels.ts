/** Fixed pages, by path. */
const FIXED: Record<string, string> = {
  "/": "Home",
  "/overview": "Dashboard",
  "/searches": "Searches",
  "/searches/new": "New search",
  "/leads": "Leads",
  "/pipeline": "Pipeline",
  "/settings": "Settings",
  "/settings/profile": "Profile",
  "/settings/team": "Team",
  "/settings/branding": "Branding",
  "/settings/outreach": "Outreach",
  "/settings/templates": "Templates",
  "/settings/billing": "Billing",
  "/settings/notifications": "Notifications",
  "/admin": "Admin",
  "/admin/costs": "Costs",
  "/admin/funnel": "Funnel",
  "/help": "Help center",
  "/app/help": "How it works",
  "/blog": "Blog",
  "/pricing": "Pricing",
  "/how-it-works": "How it works",
  "/features": "Features",
  "/examples": "Sample reports",
  "/changelog": "Changelog",
  "/privacy": "Privacy policy",
  "/terms": "Terms",
  "/refund-policy": "Refund policy",
  "/acceptable-use": "Acceptable use",
};

/** Pages with an id in the path, named by what they show. */
const PATTERNS: [RegExp, string][] = [
  [/^\/searches\/[^/]+$/, "search"],
  [/^\/leads\/[^/]+$/, "lead"],
  [/^\/proposals\/[^/]+$/, "proposal"],
  [/^\/help\/[^/]+$/, "article"],
  [/^\/blog\/[^/]+$/, "post"],
  [/^\/examples\/[^/]+$/, "sample report"],
  [/^\/r\/[^/]+$/, "report"],
  [/^\/p\/[^/]+$/, "proposal"],
];

/** A short name for the page at `url`, for "Back to …". Null for pages without one. */
export function pageLabelFor(url: string): string | null {
  const path = url.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
  if (path in FIXED) return FIXED[path];
  return PATTERNS.find(([pattern]) => pattern.test(path))?.[1] ?? null;
}
