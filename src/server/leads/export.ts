import "server-only";
import { and, asc, desc, eq, inArray, isNull, lte } from "drizzle-orm";
import { routes } from "@/config/routes";
import { db } from "@/db";
import { businessContacts, businesses, issues, leads, reports, searches } from "@/db/schema";
import { env } from "@/env";
import type { ExportLead } from "@/lib/leads/crm-export";
import { LEADS_TABLE_LIMIT } from "./queries";

const TOP_ISSUES = 3;
const RANK = { high: 0, medium: 1, low: 2 } as const;

/**
 * The workspace's leads as export rows: listing details, the best public
 * contacts enrichment found, the top issues of the latest scan and the
 * newest report link. All active leads, or only the ones chosen.
 */
export async function listExportLeads(workspaceId: string, leadIds: string[] | null): Promise<ExportLead[]> {
  const rows = await db
    .select({
      leadId: leads.id,
      businessId: businesses.id,
      scanId: leads.latestScanId,
      score: leads.opportunityScore,
      name: businesses.name,
      website: businesses.website,
      domain: businesses.domain,
      category: businesses.category,
      address: businesses.address,
      city: businesses.city,
      region: businesses.region,
      postalCode: businesses.postalCode,
      country: businesses.country,
      phone: businesses.phone,
      email: businesses.email,
      niche: searches.niche,
      location: searches.location,
    })
    .from(leads)
    .innerJoin(businesses, eq(businesses.id, leads.businessId))
    .leftJoin(searches, eq(searches.id, leads.searchId))
    .where(
      and(
        eq(leads.workspaceId, workspaceId),
        isNull(leads.archivedAt),
        leadIds ? inArray(leads.id, leadIds) : undefined,
      ),
    )
    .orderBy(desc(leads.createdAt))
    .limit(LEADS_TABLE_LIMIT);
  if (rows.length === 0) return [];

  const businessIds = rows.map((r) => r.businessId);
  const scanIds = rows.flatMap((r) => (r.scanId ? [r.scanId] : []));
  const [contacts, scanIssues, leadReports] = await Promise.all([
    db.select().from(businessContacts).where(inArray(businessContacts.businessId, businessIds)),
    scanIds.length
      ? db
          .select({ scanId: issues.scanId, title: issues.title })
          .from(issues)
          .where(and(inArray(issues.scanId, scanIds), lte(issues.sortOrder, 20)))
          .orderBy(asc(issues.sortOrder))
      : [],
    db
      .select({ leadId: reports.leadId, slug: reports.slug })
      .from(reports)
      .where(and(eq(reports.workspaceId, workspaceId), inArray(reports.leadId, rows.map((r) => r.leadId))))
      .orderBy(desc(reports.createdAt)),
  ]);

  const contactsOf = (businessId: string, kind: string, label?: string) =>
    contacts
      .filter((c) => c.businessId === businessId && c.kind === kind && (label === undefined || c.label === label))
      .sort((a, b) => RANK[a.confidence] - RANK[b.confidence]);

  return rows.map((row) => {
    const email = contactsOf(row.businessId, "email")[0]?.value ?? row.email;
    const person = contactsOf(row.businessId, "person")[0];
    const slug = leadReports.find((r) => r.leadId === row.leadId)?.slug;
    return {
      name: row.name,
      website: row.website,
      domain: row.domain,
      category: row.category,
      address: row.address,
      city: row.city,
      region: row.region,
      postalCode: row.postalCode,
      country: row.country,
      phone: row.phone ?? contactsOf(row.businessId, "phone")[0]?.value ?? null,
      email,
      whatsapp: contactsOf(row.businessId, "whatsapp")[0]?.value ?? null,
      instagram: contactsOf(row.businessId, "social", "instagram")[0]?.value ?? null,
      facebook: contactsOf(row.businessId, "social", "facebook")[0]?.value ?? null,
      linkedin: contactsOf(row.businessId, "social", "linkedin")[0]?.value ?? null,
      contactName: person?.value ?? null,
      contactRole: person?.label ?? null,
      opportunityScore: row.score,
      topIssues: scanIssues.filter((i) => i.scanId === row.scanId).slice(0, TOP_ISSUES).map((i) => i.title),
      reportUrl: slug ? new URL(routes.report(slug), env.NEXT_PUBLIC_APP_URL).toString() : null,
      foundBy: row.niche && row.location ? `${row.niche} in ${row.location}` : null,
    };
  });
}
