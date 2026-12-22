import "server-only";
import * as Sentry from "@sentry/nextjs";
import { and, eq, isNull, sql } from "drizzle-orm";
import { routes } from "@/config/routes";
import { db } from "@/db";
import { businesses, leadEvents, leads, members, reports, users } from "@/db/schema";
import { env } from "@/env";
import { reportOpenedEmail } from "@/lib/email/templates/report-opened";
import { sendEmail } from "@/lib/email/send";

/** Is this user a member of the workspace that owns the report? Their views do not count. */
export async function isWorkspaceMember(workspaceId: string, userId: string): Promise<boolean> {
  const member = await db.query.members.findFirst({
    where: and(eq(members.workspaceId, workspaceId), eq(members.userId, userId)),
    columns: { id: true },
  });
  return Boolean(member);
}

/**
 * Counts one prospect view: bumps the counters and adds a timeline event.
 * Returns whether this was the first view ever, which triggers the email.
 */
export async function recordReportView(reportId: string): Promise<{ first: boolean } | null> {
  return db.transaction(async (tx) => {
    const [report] = await tx
      .update(reports)
      .set({
        viewCount: sql`${reports.viewCount} + 1`,
        lastViewedAt: sql`now()`,
        firstViewedAt: sql`coalesce(${reports.firstViewedAt}, now())`,
      })
      .where(and(eq(reports.id, reportId), eq(reports.isPublic, true)))
      .returning({ workspaceId: reports.workspaceId, leadId: reports.leadId, viewCount: reports.viewCount });
    if (!report) return null;

    await tx.insert(leadEvents).values({
      workspaceId: report.workspaceId,
      leadId: report.leadId,
      type: "report_viewed",
      data: { reportId, viewCount: report.viewCount },
    });
    return { first: report.viewCount === 1 };
  });
}

/**
 * Emails the person who created the report (or the workspace owner) the
 * first time a prospect opens it. The claim on ownerNotifiedAt makes sure
 * only one email goes out, however many views arrive at once. Never throws.
 */
export async function notifyReportOpened(reportId: string): Promise<void> {
  try {
    const [claimed] = await db
      .update(reports)
      .set({ ownerNotifiedAt: new Date() })
      .where(and(eq(reports.id, reportId), isNull(reports.ownerNotifiedAt)))
      .returning({
        slug: reports.slug,
        workspaceId: reports.workspaceId,
        leadId: reports.leadId,
        createdById: reports.createdById,
      });
    if (!claimed) return;

    const [creator, owner, business] = await Promise.all([
      claimed.createdById
        ? db.query.users.findFirst({ where: eq(users.id, claimed.createdById), columns: { email: true } })
        : null,
      db
        .select({ email: users.email })
        .from(members)
        .innerJoin(users, eq(users.id, members.userId))
        .where(and(eq(members.workspaceId, claimed.workspaceId), eq(members.role, "owner")))
        .limit(1)
        .then((rows) => rows[0] ?? null),
      db
        .select({ name: businesses.name })
        .from(leads)
        .innerJoin(businesses, eq(businesses.id, leads.businessId))
        .where(eq(leads.id, claimed.leadId))
        .limit(1)
        .then((rows) => rows[0] ?? null),
    ]);
    const to = creator?.email ?? owner?.email;
    if (!to || !business) return;

    await sendEmail({
      to,
      tag: "report_opened",
      workspaceId: claimed.workspaceId,
      idempotencyKey: `report-opened:${reportId}`,
      content: reportOpenedEmail({
        businessName: business.name,
        leadUrl: new URL(routes.lead(claimed.leadId), env.NEXT_PUBLIC_APP_URL).toString(),
        reportUrl: new URL(routes.report(claimed.slug), env.NEXT_PUBLIC_APP_URL).toString(),
      }),
    });
  } catch (error) {
    Sentry.captureException(error, { tags: { area: "report_view", reportId } });
  }
}
