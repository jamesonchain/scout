import "server-only";
import * as Sentry from "@sentry/nextjs";
import { and, asc, count, eq, gt } from "drizzle-orm";
import { OUTREACH_DAILY_LIMIT_PER_LEAD } from "@/config/outreach";
import { SERVICE_IDS, type ServiceId } from "@/config/onboarding";
import { routes } from "@/config/routes";
import { db } from "@/db";
import { businesses, emailDrafts, issues, leadEvents, leads, reports, scans, users, workspaces } from "@/db/schema";
import { env } from "@/env";
import { finalizeDraftBody } from "@/lib/outreach/finalize";
import { pickPitchIssues } from "@/lib/outreach/pick-issues";
import { outreachTemplate } from "@/lib/outreach/templates";
import { siteHealthScore } from "@/lib/reports/health";
import { AiError, getAi } from "@/server/ai";
import { classifyAiFailure } from "@/server/ai/failure";
import { writeAudit } from "@/server/audit/log";
import { unlockLeads } from "@/server/credits/ledger";
import { createReport } from "@/server/reports/create";
import { enqueueReportPreview } from "@/server/reports/enqueue";
import { findDoNotContactBlock } from "./do-not-contact";
import { writeOutreachCopy } from "./write";

export type GenerateOutreachResult =
  | { ok: true; reportCreated: boolean }
  | {
      ok: false;
      reason:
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
    };

type Context = {
  lead: typeof leads.$inferSelect;
  business: typeof businesses.$inferSelect;
  workspace: typeof workspaces.$inferSelect;
  scan: typeof scans.$inferSelect | null;
  report: { id: string; slug: string; created: boolean } | null;
};

/**
 * The lead, business and workspace to write for. A business with a website
 * needs its report (created first when there is none for the latest scan);
 * one without a website has nothing to audit, so it is unlocked with one
 * credit like a scan would, and pitched a first site instead.
 */
async function loadContext(input: { workspaceId: string; leadId: string; actorId: string }): Promise<Context | GenerateOutreachResult> {
  const [base] = await db
    .select({ lead: leads, business: businesses, workspace: workspaces })
    .from(leads)
    .innerJoin(businesses, eq(businesses.id, leads.businessId))
    .innerJoin(workspaces, eq(workspaces.id, leads.workspaceId))
    .where(and(eq(leads.id, input.leadId), eq(leads.workspaceId, input.workspaceId)))
    .limit(1);
  if (!base) return { ok: false, reason: "not_found" };
  if (await findDoNotContactBlock(input.workspaceId, base.business.id)) return { ok: false, reason: "do_not_contact" };

  if (!base.business.website) {
    const unlocked = await unlockLeads({ workspaceId: input.workspaceId, leadIds: [input.leadId], actorId: input.actorId });
    if (!unlocked.ok) return { ok: false, reason: "no_credits" };
    return { ...base, scan: null, report: null };
  }

  const report = await createReport(input);
  if (!report.ok) return { ok: false, reason: report.reason };
  if (report.created) await enqueueReportPreview(report.reportId, input.workspaceId);
  const [withScan] = await db
    .select({ scan: scans })
    .from(reports)
    .innerJoin(scans, eq(scans.id, reports.scanId))
    .where(eq(reports.id, report.reportId))
    .limit(1);
  if (!withScan) return { ok: false, reason: "not_found" };
  return { ...base, scan: withScan.scan, report: { id: report.reportId, slug: report.slug, created: report.created } };
}

const DAY_MS = 24 * 60 * 60 * 1000;

function asService(value: string | null): ServiceId | null {
  return SERVICE_IDS.includes(value as ServiceId) ? (value as ServiceId) : null;
}

/**
 * Writes a lead's outreach drafts: five subject lines, a first email in
 * each tone and two follow ups. For a business with a website they name
 * real audit findings and link the lead's report; for one without, they
 * pitch a first site. Every draft ends with the sender's business details
 * and an opt out. Refuses anyone on the do not contact list. Replaces the
 * lead's earlier drafts.
 */
export async function generateOutreach(input: {
  workspaceId: string;
  leadId: string;
  actorId: string;
  /** Fill the ready-made template instead of asking the AI, for when the AI is down. */
  useTemplate?: boolean;
}): Promise<GenerateOutreachResult> {
  const [recent] = await db
    .select({ n: count() })
    .from(leadEvents)
    .where(
      and(
        eq(leadEvents.leadId, input.leadId),
        eq(leadEvents.workspaceId, input.workspaceId),
        eq(leadEvents.type, "email_drafted"),
        gt(leadEvents.createdAt, new Date(Date.now() - DAY_MS)),
      ),
    );
  if ((recent?.n ?? 0) >= OUTREACH_DAILY_LIMIT_PER_LEAD) return { ok: false, reason: "rate_limited" };

  const context = await loadContext(input);
  if ("ok" in context) return context;
  const row = context;
  const hasWebsite = row.report !== null;

  const [scanIssues, actor] = await Promise.all([
    row.scan ? db.select().from(issues).where(eq(issues.scanId, row.scan.id)).orderBy(asc(issues.sortOrder)) : [],
    db.query.users.findFirst({ where: eq(users.id, input.actorId), columns: { name: true } }),
  ]);

  const service = asService(row.workspace.serviceType);
  const senderName = row.workspace.ctaName?.trim() || actor?.name?.trim() || row.workspace.name;
  const reportUrl = row.report ? new URL(routes.report(row.report.slug), env.NEXT_PUBLIC_APP_URL).toString() : null;

  const prompt = {
    sender: { name: senderName, service, businessName: row.workspace.name, priceRange: row.workspace.priceRange },
    business: {
      name: row.business.name,
      category: row.business.category,
      city: row.business.city,
      rating: row.business.rating,
      reviewCount: row.business.reviewCount,
      hasWebsite,
    },
    healthScore: row.scan?.categoryScores ? siteHealthScore(row.scan.categoryScores) : null,
    issues: pickPitchIssues(scanIssues, service),
  };

  let copy;
  try {
    copy = input.useTemplate
      ? outreachTemplate(prompt)
      : await writeOutreachCopy({ workspaceId: input.workspaceId, leadId: input.leadId, ...prompt });
  } catch (error) {
    if (error instanceof AiError) {
      // A refusal (bad key, no billing, blocked model) will not fix itself: tell whoever runs Scout.
      if (!error.retryable) {
        console.error("Outreach AI call refused:", error.cause ?? error);
        Sentry.captureException(error, { tags: { feature: "outreach" } });
      }
      const failure = classifyAiFailure(error);
      return { ok: false, reason: failure === "billing" ? "ai_billing" : failure === "rate_limit" ? "ai_rate_limited" : failure === "unavailable" ? "ai_unavailable" : "ai_failed" };
    }
    throw error;
  }

  const fill = (body: string) =>
    finalizeDraftBody(body, {
      reportUrl,
      senderName,
      businessName: row.workspace.name,
      address: row.workspace.senderAddress,
    });
  const [firstSubject] = copy.subjects;
  const shared = {
    workspaceId: input.workspaceId,
    leadId: input.leadId,
    reportId: row.report?.id ?? null,
    createdById: input.actorId,
    model: input.useTemplate ? "template" : (getAi()?.model ?? null),
  };

  await db.transaction(async (tx) => {
    await tx.delete(emailDrafts).where(and(eq(emailDrafts.leadId, input.leadId), eq(emailDrafts.workspaceId, input.workspaceId)));
    await tx.insert(emailDrafts).values([
      ...(["friendly", "direct", "expert"] as const).map((tone) => ({
        ...shared,
        kind: "initial" as const,
        tone,
        subject: firstSubject,
        subjectOptions: copy.subjects,
        body: fill(copy.emails[tone]),
      })),
      ...copy.followUps.map((body, i) => ({
        ...shared,
        kind: i === 0 ? ("follow_up_1" as const) : ("follow_up_2" as const),
        tone: null,
        subject: `Re: ${firstSubject}`,
        subjectOptions: [],
        body: fill(body),
      })),
    ]);
    await tx.insert(leadEvents).values({
      workspaceId: input.workspaceId,
      leadId: input.leadId,
      actorId: input.actorId,
      type: "email_drafted",
      data: { reportId: row.report?.id ?? null },
    });
    await writeAudit(
      {
        action: "outreach.drafted",
        workspaceId: input.workspaceId,
        actorId: input.actorId,
        targetType: "lead",
        targetId: input.leadId,
      },
      tx,
    );
  });

  return { ok: true, reportCreated: row.report?.created ?? false };
}
