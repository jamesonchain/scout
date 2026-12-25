"use server";

import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { leads } from "@/db/schema";
import { inlineSteps } from "@/server/discovery/run";
import { checkBusinessContacts } from "@/server/enrichment/from-scan";
import { requireWorkspace } from "@/server/workspaces/current";

export type ContactCheckActionResult = { ok: true; changed: boolean } | { ok: false };

/**
 * Looks for a way to reach the lead's business when its page opens and no
 * one has looked yet: the contact waterfall, at Scout's cost, never a
 * credit. `changed` says whether the page should refresh.
 */
export async function checkLeadContactsAction(leadId: string): Promise<ContactCheckActionResult> {
  const id = z.string().min(1).max(64).safeParse(leadId);
  if (!id.success) return { ok: false };
  const { workspace } = await requireWorkspace();
  const [lead] = await db
    .select({ businessId: leads.businessId })
    .from(leads)
    .where(and(eq(leads.id, id.data), eq(leads.workspaceId, workspace.id)))
    .limit(1);
  if (!lead) return { ok: false };
  const result = await checkBusinessContacts(lead.businessId, inlineSteps, { workspaceId: workspace.id, leadId: id.data });
  return { ok: true, changed: result !== null };
}
