"use server";

import { z } from "zod";
import { OUTREACH_DAILY_LIMIT_PER_LEAD } from "@/config/outreach";
import { revalidatePath } from "next/cache";
import { routes } from "@/config/routes";
import { fieldErrors } from "@/lib/validation/settings";
import { outreachLogSchema } from "@/lib/validation/outreach-log";
import { addDoNotContact } from "@/server/outreach/do-not-contact";
import { generateOutreach, type GenerateOutreachResult } from "@/server/outreach/generate";
import { generateMessages } from "@/server/outreach/generate-messages";
import { logOutreach } from "@/server/outreach/log";
import { parseDoNotContact } from "@/lib/outreach/do-not-contact";
import { chooseSubject, updateDraftBody } from "@/server/outreach/update";
import { rateLimitError } from "@/server/rate-limit";
import { requireWorkspace } from "@/server/workspaces/current";

type ActionResult = { ok: true } | { ok: false; error: string };

const idSchema = z.string().min(1).max(64);
const bodySchema = z.string().trim().min(20, "The email is too short to send.").max(5_000, "Keep the email under 5,000 characters.");
const subjectSchema = z.string().trim().min(1, "Add a subject line.").max(120, "Keep the subject under 120 characters.");

const GENERATE_ERRORS: Record<Exclude<GenerateOutreachResult, { ok: true }>["reason"], string> = {
  not_found: "This lead no longer exists.",
  locked: "Scan this lead before writing emails.",
  not_scanned: "Wait for the website scan to finish, then write the emails.",
  rate_limited: `These emails have been written ${OUTREACH_DAILY_LIMIT_PER_LEAD} times today. Edit them, or try again tomorrow.`,
  ai_unavailable: "The AI writer isn't available right now.",
  ai_failed: "The AI writer didn't respond. Try again in a moment.",
  ai_billing: "AI billing not enabled: the AI provider behind Scout needs billing turned on before it can write.",
  ai_rate_limited: "Rate limit reached: the AI writer is busy right now. Try again in a minute.",
  no_credits: "You're out of credits. Add credits to write emails for this lead.",
  do_not_contact: "This business is on your do not contact list, so Scout won't write to it.",
};

/** AI failures where the ready-made template still works. */
const TEMPLATE_FALLBACK = new Set(["ai_unavailable", "ai_failed", "ai_billing", "ai_rate_limited"]);

export type GenerateActionResult = { ok: true } | { ok: false; error: string; templateAvailable?: boolean };

/**
 * Writes (or rewrites) a lead's outreach drafts with the AI, or with the
 * ready-made template when asked. When the AI fails, says why and whether
 * the template can stand in.
 */
export async function generateOutreachAction(leadId: string, options: { useTemplate?: boolean } = {}): Promise<GenerateActionResult> {
  const parsed = idSchema.safeParse(leadId);
  if (!parsed.success) return { ok: false, error: GENERATE_ERRORS.not_found };

  const { user, workspace } = await requireWorkspace();
  // Each lead already has a daily cap; this one caps AI calls across the whole workspace.
  const slow = options.useTemplate ? null : await rateLimitError("outreach", workspace.id);
  if (slow) return { ok: false, error: slow };
  const result = await generateOutreach({
    workspaceId: workspace.id,
    leadId: parsed.data,
    actorId: user.id,
    useTemplate: options.useTemplate === true,
  });
  if (result.ok) return { ok: true };
  return { ok: false, error: GENERATE_ERRORS[result.reason], templateAvailable: TEMPLATE_FALLBACK.has(result.reason) };
}

/**
 * Writes (or rewrites) a phone lead's WhatsApp and SMS messages and call
 * script with the AI, or with the ready-made template when asked.
 */
export async function generateMessagesAction(leadId: string, options: { useTemplate?: boolean } = {}): Promise<GenerateActionResult> {
  const parsed = idSchema.safeParse(leadId);
  if (!parsed.success) return { ok: false, error: GENERATE_ERRORS.not_found };

  const { user, workspace } = await requireWorkspace();
  const slow = options.useTemplate ? null : await rateLimitError("outreach", workspace.id);
  if (slow) return { ok: false, error: slow };
  const result = await generateMessages({
    workspaceId: workspace.id,
    leadId: parsed.data,
    actorId: user.id,
    useTemplate: options.useTemplate === true,
  });
  if (result.ok) return { ok: true };
  const error = GENERATE_ERRORS[result.reason].replace("write emails", "write messages").replace("writing emails", "writing messages");
  return { ok: false, error, templateAvailable: TEMPLATE_FALLBACK.has(result.reason) };
}

/** Saves edits to one draft's body. */
export async function saveDraftBodyAction(draftId: string, body: string): Promise<ActionResult> {
  const id = idSchema.safeParse(draftId);
  if (!id.success) return { ok: false, error: "This draft no longer exists." };
  const text = bodySchema.safeParse(body);
  if (!text.success) return { ok: false, error: text.error.issues[0].message };

  const { workspace } = await requireWorkspace();
  const saved = await updateDraftBody(workspace.id, id.data, text.data);
  return saved ? { ok: true } : { ok: false, error: "This draft no longer exists." };
}

/** Uses one subject line for the lead's first emails and follow ups. */
export async function chooseSubjectAction(leadId: string, subject: string): Promise<ActionResult> {
  const id = idSchema.safeParse(leadId);
  if (!id.success) return { ok: false, error: "This lead no longer exists." };
  const text = subjectSchema.safeParse(subject);
  if (!text.success) return { ok: false, error: text.error.issues[0].message };

  const { workspace } = await requireWorkspace();
  const saved = await chooseSubject(workspace.id, id.data, text.data);
  return saved ? { ok: true } : { ok: false, error: "Write the emails first." };
}

type FormResult = { ok: true; message: string } | { ok: false; error?: string; fieldErrors?: Record<string, string> };

/**
 * Logs how the user reached a lead and what happened. "Not interested" can
 * also put the business's address on the do not contact list in one go.
 */
export async function logOutreachAction(leadId: string, _: FormResult | null, formData: FormData): Promise<FormResult> {
  const id = idSchema.safeParse(leadId);
  if (!id.success) return { ok: false, error: "This lead no longer exists." };
  const parsed = outreachLogSchema.safeParse({
    channel: formData.get("channel"),
    status: formData.get("status"),
    note: formData.get("note") ?? "",
    followUpOn: formData.get("followUpOn") ?? "",
  });
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error) };

  const { user, workspace } = await requireWorkspace();
  const logged = await logOutreach({ workspaceId: workspace.id, leadId: id.data, actorId: user.id, entry: parsed.data });
  if (!logged) return { ok: false, error: "This lead no longer exists." };

  const block = parseDoNotContact(String(formData.get("doNotContact") ?? ""));
  if (parsed.data.status === "not_interested" && block) {
    await addDoNotContact({ workspaceId: workspace.id, actorId: user.id, entry: block, reason: "Not interested" });
  }
  revalidatePath(routes.lead(id.data));
  return {
    ok: true,
    message: parsed.data.followUpOn ? "Logged. Scout will remind you to follow up." : "Logged.",
  };
}
