import "server-only";
import { and, desc, eq, gt } from "drizzle-orm";
import { TEMPLATE_BY_ID, type TemplateId } from "@/config/templates";
import { db } from "@/db";
import { businesses, leads, outreachLog } from "@/db/schema";
import { suggestedFollowUp, TEMPLATE_ACTIONS, TEMPLATE_USE_DEDUPE_MS, type TemplateAction, templateUseNote } from "@/lib/templates/usage";
import { findDoNotContactBlock } from "./do-not-contact";
import { logOutreach } from "./log";

export type TemplateUseResult =
  | { ok: true; followUpAt: Date | null; logged: boolean }
  | { ok: false; reason: "not_found" | "locked" | "do_not_contact" };

/**
 * Records that a template went out, so the outreach log fills itself in:
 * the channel, the template's name and a suggested follow up, which also
 * becomes the deal's next step. A business on the do not contact list is
 * refused, and so is a lead with no website that was never unlocked.
 * Clicking the same button again within a few minutes is one send, not two.
 */
export async function logTemplateUse(input: {
  workspaceId: string;
  leadId: string;
  actorId: string;
  templateId: TemplateId;
  action: TemplateAction;
  now?: Date;
}): Promise<TemplateUseResult> {
  const now = input.now ?? new Date();
  const [row] = await db
    .select({ businessId: leads.businessId, unlockedAt: leads.unlockedAt, website: businesses.website })
    .from(leads)
    .innerJoin(businesses, eq(businesses.id, leads.businessId))
    .where(and(eq(leads.id, input.leadId), eq(leads.workspaceId, input.workspaceId)))
    .limit(1);
  if (!row) return { ok: false, reason: "not_found" };
  if (!row.website && !row.unlockedAt) return { ok: false, reason: "locked" };
  if (await findDoNotContactBlock(input.workspaceId, row.businessId)) return { ok: false, reason: "do_not_contact" };

  const template = TEMPLATE_BY_ID[input.templateId];
  const channel = TEMPLATE_ACTIONS[input.action].channel;
  const note = templateUseNote(template, input.action);
  const followUpAt = suggestedFollowUp(template, now);

  const recent = await db.query.outreachLog.findFirst({
    where: and(
      eq(outreachLog.workspaceId, input.workspaceId),
      eq(outreachLog.leadId, input.leadId),
      eq(outreachLog.channel, channel),
      eq(outreachLog.note, note),
      gt(outreachLog.createdAt, new Date(now.getTime() - TEMPLATE_USE_DEDUPE_MS)),
    ),
    orderBy: desc(outreachLog.createdAt),
    columns: { followUpAt: true },
  });
  if (recent) return { ok: true, followUpAt: recent.followUpAt, logged: false };

  await logOutreach({
    workspaceId: input.workspaceId,
    leadId: input.leadId,
    actorId: input.actorId,
    entry: { channel, status: "sent", note, followUpOn: followUpAt },
  });
  return { ok: true, followUpAt, logged: true };
}
