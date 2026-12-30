"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { routes } from "@/config/routes";
import { env } from "@/env";
import { mockupContentSchema } from "@/lib/validation/mockup";
import { OUTREACH_CHANNELS, type OutreachChannelId } from "@/lib/validation/outreach-log";
import { advanceLeadToStage } from "@/server/pipeline/deals";
import { draftMockup, getLeadMockup, mockupSender, recordMockupShare, saveMockup } from "@/server/mockups/mockups";
import { requireWorkspace } from "@/server/workspaces/current";

const idSchema = z.string().min(1).max(64);

export type MockupActionResult =
  | { ok: true; url: string; pdfUrl: string; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

/** Saves the editor's version, making the mockup on the first save. */
async function save(leadId: unknown, content: unknown) {
  const id = idSchema.safeParse(leadId);
  if (!id.success) return { error: "This lead no longer exists." } as const;
  const parsed = mockupContentSchema.safeParse(content);
  if (!parsed.success) {
    const fieldErrors = Object.fromEntries(parsed.error.issues.map((i) => [i.path.join("."), i.message]));
    return { error: parsed.error.issues[0]?.message ?? "Check the mockup and try again.", fieldErrors } as const;
  }
  const { user, workspace } = await requireWorkspace();
  const existing = await getLeadMockup(workspace.id, id.data);
  const draft = existing ?? (await draftMockup(workspace.id, id.data, await mockupSender(workspace, user)));
  if (!draft) return { error: "This lead no longer exists." } as const;
  const mockup = await saveMockup({ workspaceId: workspace.id, leadId: id.data, actorId: user.id, content: parsed.data, draft });
  return { mockup, user, workspace, leadId: id.data } as const;
}

const links = (slug: string) => ({
  url: new URL(routes.mockup(slug), env.NEXT_PUBLIC_APP_URL).toString(),
  pdfUrl: routes.mockupPdf(slug),
});

export async function saveMockupAction(leadId: string, content: unknown): Promise<MockupActionResult> {
  const result = await save(leadId, content);
  if ("error" in result) return { ok: false, error: result.error!, ...(result.fieldErrors ? { fieldErrors: result.fieldErrors } : {}) };
  revalidatePath(routes.lead(result.leadId));
  return { ok: true, ...links(result.mockup.slug), message: "Mockup saved." };
}

/**
 * Saves the mockup and records that it was shared, as a link or a PDF: in
 * the outreach log (on the channel the user is sending it by) and on the mockup.
 */
export async function shareMockupAction(
  leadId: string,
  content: unknown,
  via: "link" | "pdf",
  channel: OutreachChannelId,
): Promise<MockupActionResult> {
  if (via !== "link" && via !== "pdf") return { ok: false, error: "Choose how to share it." };
  if (!(channel in OUTREACH_CHANNELS)) return { ok: false, error: "Choose how you're sending it." };
  const result = await save(leadId, content);
  if ("error" in result) return { ok: false, error: result.error!, ...(result.fieldErrors ? { fieldErrors: result.fieldErrors } : {}) };
  await recordMockupShare({
    workspaceId: result.workspace.id,
    leadId: result.leadId,
    actorId: result.user.id,
    mockupId: result.mockup.id,
    via,
    channel,
  });
  revalidatePath(routes.lead(result.leadId));
  revalidatePath(routes.pipeline);
  return { ok: true, ...links(result.mockup.slug), message: "Logged in the outreach log." };
}

/** After sharing: moves the lead's deal to Proposal (adding it to the pipeline if needed). */
export async function moveToProposalAction(leadId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const id = idSchema.safeParse(leadId);
  if (!id.success) return { ok: false, error: "This lead no longer exists." };
  const { user, workspace } = await requireWorkspace();
  const moved = await advanceLeadToStage({ workspaceId: workspace.id, leadId: id.data, stageKey: "proposal", actorId: user.id });
  if (!moved.ok) return { ok: false, error: "Couldn't move this lead. Try again from the pipeline." };
  revalidatePath(routes.lead(id.data));
  revalidatePath(routes.pipeline);
  return { ok: true };
}
