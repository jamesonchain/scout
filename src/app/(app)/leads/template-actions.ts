"use server";

import { and, count, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { businessContacts, businesses, leads, outreachLog, reports } from "@/db/schema";
import { routes } from "@/config/routes";
import { TEMPLATE_IDS } from "@/config/templates";
import { contactsChecked } from "@/lib/contacts/freshness";
import { TEMPLATE_ACTIONS, type TemplateAction } from "@/lib/templates/usage";
import { unlockLeads } from "@/server/credits/ledger";
import { inlineSteps } from "@/server/discovery/run";
import { checkBusinessContacts } from "@/server/enrichment/from-scan";
import { logTemplateUse } from "@/server/outreach/template-use";
import { requireWorkspace } from "@/server/workspaces/current";

const useSchema = z.object({
  leadId: z.string().min(1).max(64),
  templateId: z.enum(TEMPLATE_IDS),
  action: z.enum(Object.keys(TEMPLATE_ACTIONS) as [TemplateAction, ...TemplateAction[]]),
});

export type TemplateUseActionResult =
  | {
      ok: true;
      followUpOn: string | null;
      logged: boolean;
      /** This was the workspace's first logged send, and it carried a report: celebrate it once. */
      firstReportSent: boolean;
      workspaceId: string;
    }
  | { ok: false; error: string };

const USE_ERRORS = {
  not_found: "This lead no longer exists.",
  locked: "Unlock this lead before using a template.",
  do_not_contact: "This business is on your do not contact list.",
} as const;

/** Logs that a template was sent, with a suggested follow up. Called as the person copies or opens it. */
export async function logTemplateUseAction(input: z.input<typeof useSchema>): Promise<TemplateUseActionResult> {
  const parsed = useSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "That template action isn't recognised." };
  const { user, workspace } = await requireWorkspace();
  const result = await logTemplateUse({ workspaceId: workspace.id, actorId: user.id, ...parsed.data });
  if (!result.ok) return { ok: false, error: USE_ERRORS[result.reason] };
  if (result.logged) revalidatePath(routes.lead(parsed.data.leadId));
  return {
    ok: true,
    followUpOn: result.followUpAt?.toISOString().slice(0, 10) ?? null,
    logged: result.logged,
    firstReportSent: result.logged && (await isFirstReportSend(workspace.id, parsed.data.leadId)),
    workspaceId: workspace.id,
  };
}

/** True when the workspace has exactly one outreach entry, just logged, for a lead with an audit report. */
async function isFirstReportSend(workspaceId: string, leadId: string): Promise<boolean> {
  const [[sent], [report]] = await Promise.all([
    db.select({ n: count() }).from(outreachLog).where(eq(outreachLog.workspaceId, workspaceId)),
    db
      .select({ id: reports.id })
      .from(reports)
      .where(and(eq(reports.workspaceId, workspaceId), eq(reports.leadId, leadId)))
      .limit(1),
  ]);
  return sent?.n === 1 && Boolean(report);
}

export type UnlockLeadActionResult = { ok: true } | { ok: false; error: string; noCredits?: boolean };

/**
 * Spends one credit to unlock a business with no website for outreach,
 * once. Looks for a way to reach it first if no one has yet: a business
 * Scout can't reach unlocks for free.
 */
export async function unlockLeadAction(leadId: string): Promise<UnlockLeadActionResult> {
  const id = z.string().min(1).max(64).safeParse(leadId);
  if (!id.success) return { ok: false, error: "This lead no longer exists." };
  const { user, workspace } = await requireWorkspace();
  const [lead] = await db
    .select({
      businessId: leads.businessId,
      enrichedAt: businesses.enrichedAt,
      direct: sql<boolean>`${businesses.phone} is not null or ${businesses.email} is not null or exists (select 1 from ${businessContacts}
        where ${businessContacts.businessId} = ${businesses.id} and ${businessContacts.kind} in ('email', 'phone', 'whatsapp'))`,
    })
    .from(leads)
    .innerJoin(businesses, eq(businesses.id, leads.businessId))
    .where(and(eq(leads.id, id.data), eq(leads.workspaceId, workspace.id)))
    .limit(1);
  if (!lead) return { ok: false, error: "This lead no longer exists." };
  if (!contactsChecked(lead.enrichedAt, lead.direct)) await checkBusinessContacts(lead.businessId, inlineSteps, { workspaceId: workspace.id, leadId: id.data });
  const result = await unlockLeads({ workspaceId: workspace.id, leadIds: [id.data], actorId: user.id });
  if (!result.ok) return { ok: false, error: "You're out of credits. Buy more to unlock this lead.", noCredits: true };
  revalidatePath(routes.lead(id.data));
  return { ok: true };
}
