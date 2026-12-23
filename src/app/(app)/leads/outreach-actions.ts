"use server";

import { z } from "zod";
import { OUTREACH_DAILY_LIMIT_PER_LEAD } from "@/config/outreach";
import { generateOutreach, type GenerateOutreachResult } from "@/server/outreach/generate";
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
  ai_unavailable: "Email writing isn't available right now. Please try again later.",
  ai_failed: "The writer didn't respond. Try again in a moment.",
  no_credits: "You're out of credits. Add credits to write emails for this lead.",
  do_not_contact: "This business is on your do not contact list, so Scout won't write to it.",
};

/** Writes (or rewrites) a lead's outreach drafts. */
export async function generateOutreachAction(leadId: string): Promise<ActionResult> {
  const parsed = idSchema.safeParse(leadId);
  if (!parsed.success) return { ok: false, error: GENERATE_ERRORS.not_found };

  const { user, workspace } = await requireWorkspace();
  // Each lead already has a daily cap; this one caps AI calls across the whole workspace.
  const slow = await rateLimitError("outreach", workspace.id);
  if (slow) return { ok: false, error: slow };
  const result = await generateOutreach({ workspaceId: workspace.id, leadId: parsed.data, actorId: user.id });
  return result.ok ? { ok: true } : { ok: false, error: GENERATE_ERRORS[result.reason] };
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
