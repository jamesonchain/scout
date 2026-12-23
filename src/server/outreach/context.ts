import "server-only";
import * as Sentry from "@sentry/nextjs";
import { and, asc, count, eq, gt } from "drizzle-orm";
import { OUTREACH_DAILY_LIMIT_PER_LEAD } from "@/config/outreach";
import { SERVICE_IDS, type ServiceId } from "@/config/onboarding";
import { routes } from "@/config/routes";
import { db } from "@/db";
import { businesses, issues, leadEvents, leads, reports, scans, users, workspaces } from "@/db/schema";
import { env } from "@/env";
import { pickPitchIssues } from "@/lib/outreach/pick-issues";
import type { OutreachPromptInput } from "@/lib/outreach/prompt";
import { siteHealthScore } from "@/lib/reports/health";
import { AiError } from "@/server/ai";
import { classifyAiFailure } from "@/server/ai/failure";
import { unlockLeads } from "@/server/credits/ledger";
import { createReport } from "@/server/reports/create";
import { enqueueReportPreview } from "@/server/reports/enqueue";
import { findDoNotContactBlock } from "./do-not-contact";

/** Why outreach could not be written, shared by emails and messages. */
export type OutreachFailure =
  | "not_found"
  | "locked"
  | "not_scanned"
  | "rate_limited"
  | "ai_unavailable"
  | "ai_failed"
  | "ai_billing"
  | "ai_rate_limited"
  | "no_credits"
  | "do_not_contact";

export type OutreachContext = {
  lead: typeof leads.$inferSelect;
  business: typeof businesses.$inferSelect;
  workspace: typeof workspaces.$inferSelect;
  scan: typeof scans.$inferSelect | null;
  report: { id: string; slug: string; created: boolean } | null;
  /** Who signs: the call to action name, else the user's name, else the workspace. */
  senderName: string;
  /** The lead's public audit report, or null for a business with no website. */
  reportUrl: string | null;
  /** The facts the AI or a template writes from. */
  prompt: OutreachPromptInput;
};

const DAY_MS = 24 * 60 * 60 * 1000;

function asService(value: string | null): ServiceId | null {
  return SERVICE_IDS.includes(value as ServiceId) ? (value as ServiceId) : null;
}

/** True when the lead's outreach was written the most times allowed in the last 24 hours. */
export async function outreachLimitReached(workspaceId: string, leadId: string): Promise<boolean> {
  const [recent] = await db
    .select({ n: count() })
    .from(leadEvents)
    .where(
      and(
        eq(leadEvents.leadId, leadId),
        eq(leadEvents.workspaceId, workspaceId),
        eq(leadEvents.type, "email_drafted"),
        gt(leadEvents.createdAt, new Date(Date.now() - DAY_MS)),
      ),
    );
  return (recent?.n ?? 0) >= OUTREACH_DAILY_LIMIT_PER_LEAD;
}

/**
 * Everything outreach for a lead is written from. Refuses anyone on the do
 * not contact list. A business with a website needs its report (created
 * first when there is none for the latest scan); one without a website has
 * nothing to audit, so it is unlocked with one credit like a scan would.
 */
export async function loadOutreachContext(input: {
  workspaceId: string;
  leadId: string;
  actorId: string;
}): Promise<OutreachContext | { ok: false; reason: OutreachFailure }> {
  const [base] = await db
    .select({ lead: leads, business: businesses, workspace: workspaces })
    .from(leads)
    .innerJoin(businesses, eq(businesses.id, leads.businessId))
    .innerJoin(workspaces, eq(workspaces.id, leads.workspaceId))
    .where(and(eq(leads.id, input.leadId), eq(leads.workspaceId, input.workspaceId)))
    .limit(1);
  if (!base) return { ok: false, reason: "not_found" };
  if (await findDoNotContactBlock(input.workspaceId, base.business.id)) return { ok: false, reason: "do_not_contact" };

  let scan: OutreachContext["scan"] = null;
  let report: OutreachContext["report"] = null;
  if (!base.business.website) {
    const unlocked = await unlockLeads({ workspaceId: input.workspaceId, leadIds: [input.leadId], actorId: input.actorId });
    if (!unlocked.ok) return { ok: false, reason: "no_credits" };
  } else {
    const created = await createReport(input);
    if (!created.ok) return { ok: false, reason: created.reason };
    if (created.created) await enqueueReportPreview(created.reportId, input.workspaceId);
    const [withScan] = await db
      .select({ scan: scans })
      .from(reports)
      .innerJoin(scans, eq(scans.id, reports.scanId))
      .where(eq(reports.id, created.reportId))
      .limit(1);
    if (!withScan) return { ok: false, reason: "not_found" };
    scan = withScan.scan;
    report = { id: created.reportId, slug: created.slug, created: created.created };
  }

  const [scanIssues, actor] = await Promise.all([
    scan ? db.select().from(issues).where(eq(issues.scanId, scan.id)).orderBy(asc(issues.sortOrder)) : [],
    db.query.users.findFirst({ where: eq(users.id, input.actorId), columns: { name: true } }),
  ]);
  const service = asService(base.workspace.serviceType);
  const senderName = base.workspace.ctaName?.trim() || actor?.name?.trim() || base.workspace.name;

  return {
    ...base,
    scan,
    report,
    senderName,
    reportUrl: report ? new URL(routes.report(report.slug), env.NEXT_PUBLIC_APP_URL).toString() : null,
    prompt: {
      sender: { name: senderName, service, businessName: base.workspace.name, priceRange: base.workspace.priceRange },
      business: {
        name: base.business.name,
        category: base.business.category,
        city: base.business.city,
        rating: base.business.rating,
        reviewCount: base.business.reviewCount,
        hasWebsite: report !== null,
      },
      healthScore: scan?.categoryScores ? siteHealthScore(scan.categoryScores) : null,
      issues: pickPitchIssues(scanIssues, service),
    },
  };
}

/**
 * The failure to show for an AI error. A refusal (bad key, no billing,
 * blocked model) will not fix itself, so it is also reported to whoever
 * runs Scout. Anything that is not an AiError is rethrown.
 */
export function outreachAiFailure(error: unknown, feature: string): OutreachFailure {
  if (!(error instanceof AiError)) throw error;
  if (!error.retryable) {
    console.error(`${feature} AI call refused:`, error.cause ?? error);
    Sentry.captureException(error, { tags: { feature } });
  }
  const failure = classifyAiFailure(error);
  if (failure === "billing") return "ai_billing";
  if (failure === "rate_limit") return "ai_rate_limited";
  return failure === "unavailable" ? "ai_unavailable" : "ai_failed";
}
