"use server";

import { z } from "zod";
import { routes } from "@/config/routes";
import { env } from "@/env";
import { issuePath, proposalFormSchema, type ProposalFormInput } from "@/lib/proposals/schema";
import { createProposal } from "@/server/proposals/create";
import { saveProposal, sendProposal } from "@/server/proposals/save";
import { requireWorkspace } from "@/server/workspaces/current";

const idSchema = z.string().min(1).max(64);

const ERRORS = {
  not_found: "This proposal no longer exists. Refresh the page.",
  plan: "Proposals are part of Pro and Agency. Upgrade to send proposals.",
  locked: "This proposal was accepted, declined or has expired, so it can't be changed. Start a new one from the deal.",
  no_price: "Add a price before sending. The total is $0.",
} as const;

/** Starts (or reopens) the proposal for a deal. */
export async function createProposalAction(dealId: string): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const id = idSchema.safeParse(dealId);
  if (!id.success) return { ok: false, error: ERRORS.not_found };
  const { user, workspace } = await requireWorkspace();
  const result = await createProposal({ workspaceId: workspace.id, dealId: id.data, actorId: user.id });
  return result.ok ? { ok: true, id: result.proposalId } : { ok: false, error: ERRORS[result.reason] };
}

/** Saves the builder. Validation errors name the field, e.g. "items.1.price". */
export async function saveProposalAction(
  proposalId: string,
  form: ProposalFormInput,
): Promise<{ ok: true } | { ok: false; error: string; field?: string }> {
  const id = idSchema.safeParse(proposalId);
  if (!id.success) return { ok: false, error: ERRORS.not_found };
  const parsed = proposalFormSchema.safeParse(form);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: issue.message, field: issuePath(issue.path) };
  }
  const { workspace } = await requireWorkspace();
  const result = await saveProposal(workspace.id, id.data, parsed.data);
  return result.ok ? { ok: true } : { ok: false, error: ERRORS[result.reason] };
}

/** Sends the proposal: its public link starts working and the deal moves to Proposal. */
export async function sendProposalAction(proposalId: string): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const id = idSchema.safeParse(proposalId);
  if (!id.success) return { ok: false, error: ERRORS.not_found };
  const { user, workspace } = await requireWorkspace();
  const result = await sendProposal(workspace.id, id.data, user.id);
  if (!result.ok) return { ok: false, error: ERRORS[result.reason] };
  return { ok: true, url: new URL(routes.publicProposal(result.slug), env.NEXT_PUBLIC_APP_URL).toString() };
}
