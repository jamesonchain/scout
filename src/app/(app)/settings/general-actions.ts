"use server";

import { revalidatePath } from "next/cache";
import { type ActionResult, fail, invalid, ok } from "@/lib/action-result";
import { fieldErrors, workspaceSettingsSchema } from "@/lib/validation/settings";
import { SettingsPermissionError, renameWorkspace } from "@/server/workspaces/settings";
import { requireWorkspace } from "@/server/workspaces/current";

export async function renameWorkspaceAction(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = workspaceSettingsSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) return invalid(fieldErrors(parsed.error));

  const { user, workspace, role } = await requireWorkspace();
  try {
    await renameWorkspace({ workspaceId: workspace.id, actor: { id: user.id, role }, name: parsed.data.name });
  } catch (error) {
    if (error instanceof SettingsPermissionError) return fail(error.message);
    throw error;
  }
  revalidatePath("/", "layout");
  return ok("Workspace renamed.");
}
