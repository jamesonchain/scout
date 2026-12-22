import type { ServiceId } from "@/config/onboarding";
import type { ProposalScopeItem } from "@/db/schema";

/** How long a new proposal stays open. */
export const DEFAULT_VALID_DAYS = 14;

/**
 * Starting scope for a new proposal, by the service the user sells. Prices
 * start at zero: the user sets their own. Items are plain descriptions of
 * the work, ready to edit.
 */
export const DEFAULT_SCOPE: Record<ServiceId, Omit<ProposalScopeItem, "priceCents">[]> = {
  web_design: [
    { title: "Design", description: "A modern, mobile first design for the homepage and key pages, with two rounds of revisions." },
    { title: "Build and launch", description: "Responsive build, contact and booking forms, speed tuning, and launch on your domain." },
    { title: "Search basics", description: "Page titles, descriptions, Google Business Profile link and analytics set up." },
  ],
  seo: [
    { title: "Technical fixes", description: "Fix the speed, mobile and indexing problems found in the audit." },
    { title: "Local search", description: "Google Business Profile optimisation, citations and on-page local keywords." },
    { title: "Monthly reporting", description: "Rankings, traffic and calls from search, explained in plain English." },
  ],
  web_development: [
    { title: "Speed and stability", description: "Fix the performance issues in the audit so pages load fast on phones." },
    { title: "Conversion fixes", description: "Tap to call, working contact form and online booking." },
    { title: "Security", description: "HTTPS everywhere, updates and backups." },
  ],
  marketing: [
    { title: "Website refresh", description: "Redesign of the pages customers see first, built for phones." },
    { title: "Local search", description: "Google Business Profile, reviews strategy and on-page search basics." },
    { title: "Launch campaign", description: "Announcement email and social posts for the new site." },
  ],
};

export const DEFAULT_TERMS = `50% of the total is due to start, and the rest on launch.
Each item includes two rounds of revisions. Extra changes are quoted before work starts.
You own the finished website and its content once paid in full.
Either side can end the project with written notice; work done to that point is billed.`;

/** The scope to start from, with an optional deal value on the first item. */
export function defaultScope(service: ServiceId | null, dealValueCents: number): ProposalScopeItem[] {
  const items = DEFAULT_SCOPE[service ?? "web_design"];
  return items.map((item, i) => ({ ...item, priceCents: i === 0 ? dealValueCents : 0 }));
}

export function defaultProposalTitle(businessName: string, service: ServiceId | null): string {
  const work: Record<ServiceId, string> = {
    web_design: "Website redesign",
    seo: "Local SEO",
    web_development: "Website fixes",
    marketing: "Website and marketing",
  };
  return `${work[service ?? "web_design"]} for ${businessName}`;
}
