import type { IssueCategory, IssueSeverity } from "@/db/schema";

/** Display names and one-line explanations for the nine scan categories. */
export const SCORE_CATEGORIES: Record<IssueCategory, { label: string; description: string }> = {
  speed: { label: "Speed", description: "How fast the site loads, mostly on phones." },
  mobile: { label: "Mobile", description: "Whether the site is built for small screens." },
  seo: { label: "Search", description: "Basics Google needs to find and list the site." },
  conversion: { label: "Conversion", description: "Ways for visitors to call, enquire or book." },
  design: { label: "Design age", description: "Signs the site is old and not kept up." },
  trust: { label: "Trust", description: "Reviews, testimonials and social proof." },
  accessibility: { label: "Accessibility", description: "Whether everyone can read and use the site." },
  security: { label: "Security", description: "HTTPS and a valid certificate." },
  links: { label: "Links", description: "Links on the page that lead nowhere." },
};

/** Categories in the order the profile lists them: biggest weight first. */
export const CATEGORY_ORDER: IssueCategory[] = [
  "speed",
  "mobile",
  "seo",
  "conversion",
  "design",
  "trust",
  "accessibility",
  "security",
  "links",
];

export const SEVERITY_LABELS: Record<IssueSeverity, string> = {
  critical: "Critical",
  high: "High",
  medium: "Medium",
  low: "Low",
};
