"use server";

import { z } from "zod";
import { dealFormSchema, type DealFormInput } from "@/lib/pipeline/deal-schema";
import { addLeadToPipeline, advanceLeadToStage, moveDeal } from "@/server/pipeline/deals";
import { removeDeal, updateDeal } from "@/server/pipeline/update-deal";
import { requireWorkspace } from "@/server/workspaces/current";

type Result = { ok: true } | { ok: false; error: string };

const idSchema = z.string().min(1).max(64);
const positionSchema = z.number().finite().min(-1e12).max(1e12);
const GONE = "This deal no longer exists. Refresh the page.";

/** Puts a lead on the pipeline in New. */
export async function addToPipelineAction(leadId: string): Promise<{ ok: true; dealId: string } | { ok: false; error: string }> {
  const id = idSchema.safeParse(leadId);
  if (!id.success) return { ok: false, error: "This lead no longer exists." };
  const { user, workspace } = await requireWorkspace();
  const result = await addLeadToPipeline({ workspaceId: workspace.id, leadId: id.data, actorId: user.id });
  return result.ok ? { ok: true, dealId: result.dealId } : { ok: false, error: "This lead no longer exists." };
}

/** Puts several leads on the pipeline in one user action. Existing deals are harmless. */
export async function addLeadsToPipelineAction(leadIds: string[]): Promise<{ ok: true; added: number } | { ok: false; error: string }> {
  const ids = [...new Set(leadIds.filter((id) => typeof id === "string" && id.length > 0))].slice(0, 500);
  if (ids.length === 0) return { ok: false, error: "Choose at least one lead." };
  const { user, workspace } = await requireWorkspace();
  const results = await Promise.all(ids.map((leadId) => addLeadToPipeline({ workspaceId: workspace.id, leadId, actorId: user.id })));
  const added = results.filter((result) => result.ok).length;
  return added > 0 ? { ok: true, added } : { ok: false, error: "Those leads could not be added. Refresh and try again." };
}

/** Moves a deal to a stage and position on the board. */
export async function moveDealAction(dealId: string, stageId: string, position: number): Promise<Result> {
  const parsed = z.tuple([idSchema, idSchema, positionSchema]).safeParse([dealId, stageId, position]);
  if (!parsed.success) return { ok: false, error: GONE };
  const { user, workspace } = await requireWorkspace();
  const result = await moveDeal({
    workspaceId: workspace.id,
    dealId: parsed.data[0],
    stageId: parsed.data[1],
    position: parsed.data[2],
    actorId: user.id,
  });
  return result.ok ? { ok: true } : { ok: false, error: GONE };
}

/** Saves the deal sheet. Errors name the field that needs fixing. */
export async function updateDealAction(
  dealId: string,
  form: DealFormInput,
): Promise<Result | { ok: false; error: string; field: keyof DealFormInput }> {
  const id = idSchema.safeParse(dealId);
  if (!id.success) return { ok: false, error: GONE };
  const parsed = dealFormSchema.safeParse(form);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: issue.message, field: issue.path[0] as keyof DealFormInput };
  }
  const { workspace } = await requireWorkspace();
  return (await updateDeal(workspace.id, id.data, parsed.data)) ? { ok: true } : { ok: false, error: GONE };
}

/** Takes a deal off the pipeline. */
export async function removeDealAction(dealId: string): Promise<Result> {
  const id = idSchema.safeParse(dealId);
  if (!id.success) return { ok: false, error: GONE };
  const { workspace } = await requireWorkspace();
  return (await removeDeal(workspace.id, id.data)) ? { ok: true } : { ok: false, error: GONE };
}

/** After the user emails a lead: moves it to Contacted unless it is already further along. */
export async function markContactedAction(leadId: string): Promise<{ ok: true; moved: boolean } | { ok: false; error: string }> {
  const id = idSchema.safeParse(leadId);
  if (!id.success) return { ok: false, error: "This lead no longer exists." };
  const { user, workspace } = await requireWorkspace();
  const result = await advanceLeadToStage({ workspaceId: workspace.id, leadId: id.data, stageKey: "contacted", actorId: user.id });
  return result.ok ? { ok: true, moved: result.moved } : { ok: false, error: "This lead no longer exists." };
}
