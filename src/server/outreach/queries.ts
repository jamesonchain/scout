import "server-only";
import { and, asc, eq } from "drizzle-orm";
import type { OutreachTone } from "@/config/outreach";
import { db } from "@/db";
import { emailDrafts } from "@/db/schema";

export type DraftView = {
  id: string;
  subject: string;
  subjectOptions: string[];
  body: string;
};

export type LeadOutreach = {
  initial: Record<OutreachTone, DraftView>;
  followUps: [DraftView, DraftView];
  reportId: string | null;
  createdAt: Date;
};

const view = (d: typeof emailDrafts.$inferSelect): DraftView => ({
  id: d.id,
  subject: d.subject,
  subjectOptions: d.subjectOptions,
  body: d.body,
});

/** A lead's current outreach drafts, or null when none have been written or the set is incomplete. */
export async function getLeadOutreach(workspaceId: string, leadId: string): Promise<LeadOutreach | null> {
  const rows = await db
    .select()
    .from(emailDrafts)
    .where(and(eq(emailDrafts.workspaceId, workspaceId), eq(emailDrafts.leadId, leadId)))
    .orderBy(asc(emailDrafts.createdAt));

  const tone = (t: OutreachTone) => rows.find((r) => r.kind === "initial" && r.tone === t);
  const friendly = tone("friendly");
  const direct = tone("direct");
  const expert = tone("expert");
  const first = rows.find((r) => r.kind === "follow_up_1");
  const second = rows.find((r) => r.kind === "follow_up_2");
  if (!friendly || !direct || !expert || !first || !second) return null;

  return {
    initial: { friendly: view(friendly), direct: view(direct), expert: view(expert) },
    followUps: [view(first), view(second)],
    reportId: friendly.reportId,
    createdAt: friendly.createdAt,
  };
}
