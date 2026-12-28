import "server-only";
import { and, eq, inArray, isNull, or } from "drizzle-orm";
import { db, type Database, type Transaction } from "@/db";
import { businessContacts, businesses, leads, scans } from "@/db/schema";
import { bestReach, leadOpportunity, leadSiteNeed } from "@/lib/leads/opportunity";

type Executor = Database | Transaction;

/**
 * Recomputes the Opportunity Score of every lead of these businesses, in
 * every workspace, from what is known now: the latest finished scan (or no
 * website), the listing's rating and reviews, and the best contact found.
 * The website part comes from the scan's website health (leadSiteNeed), the
 * same number every surface shows, not from a stored score.
 * Leads with a website but no finished scan keep no score. Run after a scan
 * saves, after contacts are found and when a lead is found or reuses a scan.
 * Returns the new score of each lead it scored. With `write: false` it only
 * reports, through `onChange`, the leads whose stored score would change.
 */
export async function rescoreBusinessLeads(
  businessIds: string[],
  executor: Executor = db,
  options: { write?: boolean; onChange?: (change: { leadId: string; from: number | null; to: number }) => void } = {},
): Promise<Map<string, number>> {
  const { write = true, onChange } = options;
  const scores = new Map<string, number>();
  const ids = [...new Set(businessIds)];
  if (ids.length === 0) return scores;

  const rows = await executor
    .select({
      leadId: leads.id,
      businessId: businesses.id,
      website: businesses.website,
      rating: businesses.rating,
      reviewCount: businesses.reviewCount,
      email: businesses.email,
      phone: businesses.phone,
      socials: businesses.socials,
      categoryScores: scans.categoryScores,
      current: leads.opportunityScore,
    })
    .from(leads)
    .innerJoin(businesses, eq(businesses.id, leads.businessId))
    .leftJoin(scans, and(eq(scans.id, leads.latestScanId), eq(scans.status, "completed")))
    .where(and(inArray(leads.businessId, ids), or(isNull(businesses.website), eq(scans.status, "completed"))));
  if (rows.length === 0) return scores;

  const contacts = await executor
    .select({
      businessId: businessContacts.businessId,
      kind: businessContacts.kind,
      emailKind: businessContacts.emailKind,
      mxValid: businessContacts.mxValid,
    })
    .from(businessContacts)
    .where(inArray(businessContacts.businessId, ids));

  for (const row of rows) {
    const siteNeed = leadSiteNeed({ hasWebsite: Boolean(row.website), categoryScores: row.categoryScores });
    if (siteNeed === null) continue;
    const reach = bestReach({
      email: row.email,
      phone: row.phone,
      contacts: contacts.filter((c) => c.businessId === row.businessId),
      hasSocial: (row.socials?.length ?? 0) > 0,
    });
    const score = leadOpportunity({ siteNeed, rating: row.rating, reviewCount: row.reviewCount, reach });
    scores.set(row.leadId, score);
    if (score === row.current) continue;
    onChange?.({ leadId: row.leadId, from: row.current, to: score });
    if (write) await executor.update(leads).set({ opportunityScore: score }).where(eq(leads.id, row.leadId));
  }
  return scores;
}
