import "server-only";
import { db } from "@/db";
import { leadEvents, messageDrafts } from "@/db/schema";
import { finalizeMessage } from "@/lib/outreach/finalize-message";
import { messageTemplate } from "@/lib/outreach/message-template";
import { getAi } from "@/server/ai";
import { writeAudit } from "@/server/audit/log";
import { loadOutreachContext, outreachAiFailure, type OutreachFailure, outreachLimitReached } from "./context";
import { writeMessageCopy } from "./write-messages";

export type GenerateMessagesResult = { ok: true } | { ok: false; reason: OutreachFailure };

/**
 * Writes outreach for a lead Scout has a phone for but no email: a WhatsApp
 * or SMS opener and two follow ups, each finished with the report link (when
 * there is one), the sender's name and an opt out within 300 characters,
 * plus a 30 second call script. With useTemplate, the ready-made template
 * stands in for the AI. Shares the daily limit with emails and replaces
 * the lead's earlier messages.
 */
export async function generateMessages(input: {
  workspaceId: string;
  leadId: string;
  actorId: string;
  useTemplate?: boolean;
}): Promise<GenerateMessagesResult> {
  if (await outreachLimitReached(input.workspaceId, input.leadId)) return { ok: false, reason: "rate_limited" };

  const context = await loadOutreachContext(input);
  if ("ok" in context) return context;

  let copy;
  try {
    copy = input.useTemplate
      ? messageTemplate(context.prompt)
      : await writeMessageCopy({ workspaceId: input.workspaceId, leadId: input.leadId, ...context.prompt });
  } catch (error) {
    return { ok: false, reason: outreachAiFailure(error, "outreach_messages") };
  }

  const finish = (text: string, withLink: boolean) =>
    finalizeMessage(text, {
      reportUrl: withLink ? context.reportUrl : null,
      senderName: context.senderName,
      businessName: context.workspace.name,
    });
  const values = {
    workspaceId: input.workspaceId,
    leadId: input.leadId,
    reportId: context.report?.id ?? null,
    createdById: input.actorId,
    opener: finish(copy.opener, true),
    followUps: copy.followUps.map((text) => finish(text, false)),
    callScript: copy.callScript,
    model: input.useTemplate ? "template" : (getAi()?.model ?? null),
  };

  await db.transaction(async (tx) => {
    await tx
      .insert(messageDrafts)
      .values(values)
      .onConflictDoUpdate({ target: messageDrafts.leadId, set: { ...values, updatedAt: new Date() } });
    await tx.insert(leadEvents).values({
      workspaceId: input.workspaceId,
      leadId: input.leadId,
      actorId: input.actorId,
      type: "email_drafted",
      data: { reportId: context.report?.id ?? null, channel: "messages" },
    });
    await writeAudit(
      { action: "outreach.messages_drafted", workspaceId: input.workspaceId, actorId: input.actorId, targetType: "lead", targetId: input.leadId },
      tx,
    );
  });

  return { ok: true };
}
