"use server";

import { revalidatePath } from "next/cache";
import { type ActionResult, fail, invalid, ok, keepValues } from "@/lib/action-result";
import { fieldErrors, inviteSchema } from "@/lib/validation/settings";
import { rateLimitError } from "@/server/rate-limit";
import { removeMember } from "@/server/workspaces/members";
import { InviteError, createInvite, revokeInvite } from "@/server/workspaces/invites";
import { requireWorkspace } from "@/server/workspaces/current";

const TEAM_PATH = "/settings/team";

export async function inviteMemberAction(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = inviteSchema.safeParse({ email: formData.get("email"), role: formData.get("role") });
  if (!parsed.success) return keepValues(invalid(fieldErrors(parsed.error)), formData);

  const { user, workspace, role } = await requireWorkspace();
  // Invites send email from Scout's domain, so they are capped per workspace.
  const slow = await rateLimitError("invite", workspace.id);
  if (slow) return keepValues(fail(slow), formData);
  try {
    await createInvite({
      workspaceId: workspace.id,
      inviter: { id: user.id, name: user.name || user.email, role },
      email: parsed.data.email,
      role: parsed.data.role,
    });
  } catch (error) {
    if (error instanceof InviteError) return keepValues(fail(error.message), formData);
    throw error;
  }
  revalidatePath(TEAM_PATH);
  return ok(`Invite sent to ${parsed.data.email}.`);
}

export async function revokeInviteAction(memberId: string): Promise<ActionResult> {
  const { user, workspace, role } = await requireWorkspace();
  try {
    await revokeInvite({ workspaceId: workspace.id, memberId, actor: { id: user.id, role } });
  } catch (error) {
    if (error instanceof InviteError) return fail(error.message);
    throw error;
  }
  revalidatePath(TEAM_PATH);
  return ok("Invite revoked.");
}

export async function removeMemberAction(memberId: string): Promise<ActionResult> {
  const { user, workspace, role } = await requireWorkspace();
  const removed = await removeMember({ workspaceId: workspace.id, memberId, actor: { id: user.id, role } });
  if (!removed) return fail("That teammate can't be removed.");
  revalidatePath(TEAM_PATH);
  return ok("Teammate removed.");
}
