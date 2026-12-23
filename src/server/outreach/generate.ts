import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { emailDrafts, leadEvents } from "@/db/schema";
import { finalizeDraftBody } from "@/lib/outreach/finalize";
import { outreachTemplate } from "@/lib/outreach/templates";
import { getAi } from "@/server/ai";
import { writeAudit } from "@/server/audit/log";
import { loadOutreachContext, outreachAiFailure, type OutreachFailure, outreachLimitReached } from "./context";
import { writeOutreachCopy } from "./write";

export type GenerateOutreachResult = { ok: true; reportCreated: boolean } | { ok: false; reason: OutreachFailure };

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
  if (await outreachLimitReached(input.workspaceId, input.leadId)) return { ok: false, reason: "rate_limited" };

  const context = await loadOutreachContext(input);
  if ("ok" in context) return context;
  const row = context;
  const { senderName, reportUrl } = row;

  let copy;
  try {
    copy = input.useTemplate
      ? outreachTemplate(row.prompt)
      : await writeOutreachCopy({ workspaceId: input.workspaceId, leadId: input.leadId, ...row.prompt });
  } catch (error) {
    return { ok: false, reason: outreachAiFailure(error, "outreach") };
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
