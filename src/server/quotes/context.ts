import "server-only";
import { count, eq } from "drizzle-orm";
import { SERVICE_IDS, type ServiceId } from "@/config/onboarding";
import { planFeatures } from "@/config/plans";
import { db } from "@/db";
import { businesses } from "@/db/schema";
import type { QuoteContext } from "@/lib/quotes/quote";
import { suggestScope } from "@/lib/quotes/scope";
import { getLeadDetail } from "@/server/leads/queries";
import { getSenderPricing } from "./pricing";
import { listQuoteServices } from "./services";

/** Branches of a business Scout has seen: listings that share its website. */
async function knownLocations(domain: string | null): Promise<number> {
  if (!domain) return 1;
  const [row] = await db.select({ n: count() }).from(businesses).where(eq(businesses.domain, domain));
  return Math.max(1, row?.n ?? 1);
}

/** Everything the quote builder needs for one lead, or null when the lead isn't in the workspace. */
export async function getQuoteContext(
  workspace: { id: string; city: string | null; planId: string | null; serviceType: string | null },
  userId: string,
  leadId: string,
): Promise<QuoteContext | null> {
  const lead = await getLeadDetail(workspace.id, leadId);
  if (!lead) return null;
  const { business } = lead;
  const scanned = lead.scan?.status === "completed" ? lead.scan : null;
  const [pricing, services, locations] = await Promise.all([
    getSenderPricing(workspace, userId),
    listQuoteServices(workspace.id),
    knownLocations(business.domain),
  ]);
  const scope = suggestScope({
    hasWebsite: Boolean(business.website),
    categoryScores: scanned?.categoryScores ?? null,
    issueCodes: scanned?.issues.map((issue) => issue.code) ?? [],
    searchedNiche: lead.search?.niche ?? null,
    category: business.category,
    reviewCount: business.reviewCount,
    locations,
  });
  return {
    lead: { id: lead.lead.id, name: business.name, domain: business.domain },
    scope,
    pricing,
    services,
    proposalsAllowed: planFeatures(workspace.planId).proposals,
    service: SERVICE_IDS.includes(workspace.serviceType as ServiceId) ? (workspace.serviceType as ServiceId) : null,
  };
}
