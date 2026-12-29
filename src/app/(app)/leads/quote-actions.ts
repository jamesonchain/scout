"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { routes } from "@/config/routes";
import { quoteServiceSchema, quoteToProposalSchema, type QuoteServiceInput, type QuoteToProposalInput } from "@/lib/quotes/schema";
import { getLeadDetail } from "@/server/leads/queries";
import { createProposalFromQuote } from "@/server/quotes/to-proposal";
import type { SavedService } from "@/lib/quotes/quote";
import { deleteQuoteService, saveQuoteService } from "@/server/quotes/services";
import { requireWorkspace } from "@/server/workspaces/current";
import { SERVICE_IDS, type ServiceId } from "@/config/onboarding";

const idSchema = z.string().min(1).max(64);

const ERRORS = {
  not_found: "This lead no longer exists. Refresh the page.",
  plan: "Proposals are part of Pro and Agency. Upgrade to turn quotes into proposals.",
  sent: "A proposal is already out with this client, so Scout won't overwrite it. Open it from the pipeline.",
  empty: "Give at least one item a price before making a proposal.",
  locked: "This lead's proposal was accepted, declined or has expired. Start a new one from the deal.",
  no_price: "Give at least one item a price before making a proposal.",
} as const;

/** Turns the quote into the lead's proposal and returns its id to open. */
export async function createProposalFromQuoteAction(
  leadId: string,
  quote: QuoteToProposalInput,
): Promise<{ ok: true; proposalId: string; replacedDraft: boolean } | { ok: false; error: string }> {
  const id = idSchema.safeParse(leadId);
  if (!id.success) return { ok: false, error: ERRORS.not_found };
  const parsed = quoteToProposalSchema.safeParse(quote);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? ERRORS.empty };
  const { user, workspace } = await requireWorkspace();
  const lead = await getLeadDetail(workspace.id, id.data);
  if (!lead) return { ok: false, error: ERRORS.not_found };
  const result = await createProposalFromQuote({
    workspaceId: workspace.id,
    actorId: user.id,
    leadId: id.data,
    businessName: lead.business.name,
    service: SERVICE_IDS.includes(workspace.serviceType as ServiceId) ? (workspace.serviceType as ServiceId) : null,
    quote: parsed.data,
  });
  if (!result.ok) return { ok: false, error: ERRORS[result.reason] };
  revalidatePath(routes.lead(id.data));
  revalidatePath(routes.pipeline);
  return result;
}

/** Saves a quote line for the whole workspace to reuse. */
export async function saveQuoteServiceAction(
  service: QuoteServiceInput,
): Promise<{ ok: true; service: SavedService } | { ok: false; error: string }> {
  const parsed = quoteServiceSchema.safeParse(service);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the item and try again." };
  const { user, workspace } = await requireWorkspace();
  return { ok: true, service: await saveQuoteService({ workspaceId: workspace.id, userId: user.id, service: parsed.data }) };
}

export async function deleteQuoteServiceAction(serviceId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const id = idSchema.safeParse(serviceId);
  if (!id.success) return { ok: false, error: "That service no longer exists." };
  const { user, workspace } = await requireWorkspace();
  const deleted = await deleteQuoteService({ workspaceId: workspace.id, userId: user.id, serviceId: id.data });
  return deleted ? { ok: true } : { ok: false, error: "That service no longer exists." };
}
