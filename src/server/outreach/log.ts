import "server-only";
import { and, desc, eq } from "drizzle-orm";
import type { PipelineStageKey } from "@/config/pipeline";
import { db } from "@/db";
import { deals, leads, outreachLog, users } from "@/db/schema";
import { OUTREACH_CHANNELS, type OutreachLogInput, type OutreachStatusId } from "@/lib/validation/outreach-log";
import { writeAudit } from "@/server/audit/log";
import { advanceLeadToStage } from "@/server/pipeline/deals";

/** Where a logged outcome moves the lead's deal; it never moves backwards. */
const STAGE_FOR: Partial<Record<OutreachStatusId, PipelineStageKey>> = {
  sent: "contacted",
  no_reply: "contacted",
  replied: "replied",
  meeting_booked: "meeting",
};

/**
 * Records how the user reached a lead and what happened, moves the lead's
 * deal forward to match, and turns a follow up date into the deal's next
 * step, so the usual next step reminder (in app, push, email) arrives on
 * the day. Returns false when the lead is not in the workspace.
 */
export async function logOutreach(input: {
  workspaceId: string;
  leadId: string;
  actorId: string;
  entry: OutreachLogInput;
}): Promise<boolean> {
  const lead = await db.query.leads.findFirst({
    where: and(eq(leads.id, input.leadId), eq(leads.workspaceId, input.workspaceId)),
    columns: { id: true },
  });
  if (!lead) return false;

  await db.insert(outreachLog).values({
    workspaceId: input.workspaceId,
    leadId: input.leadId,
    createdById: input.actorId,
    channel: input.entry.channel,
    status: input.entry.status,
    note: input.entry.note,
    followUpAt: input.entry.followUpOn,
  });

  const stage = STAGE_FOR[input.entry.status];
  const advanced =
    stage || input.entry.followUpOn
      ? await advanceLeadToStage({
          workspaceId: input.workspaceId,
          leadId: input.leadId,
          stageKey: stage ?? "contacted",
          actorId: input.actorId,
        })
      : null;
  if (input.entry.followUpOn && advanced?.dealId) {
    await db
      .update(deals)
      .set({
        nextStep: `Follow up by ${OUTREACH_CHANNELS[input.entry.channel].toLowerCase()}`,
        nextStepAt: input.entry.followUpOn,
        reminderSentAt: null,
      })
      .where(and(eq(deals.id, advanced.dealId), eq(deals.workspaceId, input.workspaceId)));
  }

  await writeAudit({
    action: "outreach.logged",
    workspaceId: input.workspaceId,
    actorId: input.actorId,
    targetType: "lead",
    targetId: input.leadId,
    metadata: { channel: input.entry.channel, status: input.entry.status },
  });
  return true;
}

/** A lead's outreach log, newest first, with who logged each entry. */
export async function listOutreachLog(workspaceId: string, leadId: string) {
  return db
    .select({
      id: outreachLog.id,
      channel: outreachLog.channel,
      status: outreachLog.status,
      note: outreachLog.note,
      followUpAt: outreachLog.followUpAt,
      createdAt: outreachLog.createdAt,
      actorName: users.name,
    })
    .from(outreachLog)
    .leftJoin(users, eq(users.id, outreachLog.createdById))
    .where(and(eq(outreachLog.workspaceId, workspaceId), eq(outreachLog.leadId, leadId)))
    .orderBy(desc(outreachLog.createdAt))
    .limit(50);
}
