import "server-only";
import { eq } from "drizzle-orm";
import type { ServiceId } from "@/config/onboarding";
import { db } from "@/db";
import { proposals } from "@/db/schema";
import { proposalFormSchema } from "@/lib/proposals/schema";
import { priceQuote } from "@/lib/quotes/quote";
import type { QuoteToProposalData } from "@/lib/quotes/schema";
import { quoteToProposal } from "@/lib/quotes/to-proposal";
import { addLeadToPipeline } from "@/server/pipeline/deals";
import { createProposal } from "@/server/proposals/create";
import { saveProposal } from "@/server/proposals/save";

export type QuoteProposalResult =
  | { ok: true; proposalId: string; replacedDraft: boolean }
  | { ok: false; reason: "not_found" | "plan" | "sent" | "empty" | "locked" | "no_price" };

/**
 * Turns a quote into the lead's proposal in one step: puts the lead on the
 * pipeline if it isn't, starts its proposal (or reuses the draft one), and
 * fills it with the quote's lines, total, currency and payment terms. A
 * proposal already sent to the client is never overwritten.
 */
export async function createProposalFromQuote(input: {
  workspaceId: string;
  actorId: string;
  leadId: string;
  businessName: string;
  service: ServiceId | null;
  quote: QuoteToProposalData;
}): Promise<QuoteProposalResult> {
  const deal = await addLeadToPipeline({ workspaceId: input.workspaceId, leadId: input.leadId, actorId: input.actorId });
  if (!deal.ok) return { ok: false, reason: "not_found" };
  const created = await createProposal({ workspaceId: input.workspaceId, dealId: deal.dealId, actorId: input.actorId });
  if (!created.ok) return { ok: false, reason: created.reason };

  const current = await db.query.proposals.findFirst({ where: eq(proposals.id, created.proposalId), columns: { status: true } });
  if (current?.status !== "draft") return { ok: false, reason: "sent" };

  const priced = priceQuote(input.quote.lines, { rateCents: input.quote.rateCents, minimumCents: input.quote.minimumCents });
  const form = quoteToProposal({
    quote: priced,
    currency: input.quote.currency,
    businessName: input.businessName,
    service: input.service,
    paymentTerms: input.quote.paymentTerms,
  });
  const parsed = proposalFormSchema.safeParse(form);
  if (!parsed.success || parsed.data.totalCents === 0) return { ok: false, reason: "empty" };

  const saved = await saveProposal(input.workspaceId, created.proposalId, parsed.data);
  if (!saved.ok) return { ok: false, reason: saved.reason };
  await db.update(proposals).set({ currency: input.quote.currency }).where(eq(proposals.id, created.proposalId));
  return { ok: true, proposalId: created.proposalId, replacedDraft: !created.created };
}
