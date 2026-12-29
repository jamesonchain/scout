"use server";

import { revalidatePath } from "next/cache";
import { type ActionResult, fail, invalid, ok, keepValues } from "@/lib/action-result";
import { fieldErrors, workspaceSettingsSchema } from "@/lib/validation/settings";
import { SettingsPermissionError, renameWorkspace } from "@/server/workspaces/settings";
import { requireWorkspace } from "@/server/workspaces/current";

export async function renameWorkspaceAction(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = workspaceSettingsSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) return keepValues(invalid(fieldErrors(parsed.error)), formData);

  const { user, workspace, role } = await requireWorkspace();
  try {
    await renameWorkspace({ workspaceId: workspace.id, actor: { id: user.id, role }, name: parsed.data.name });
  } catch (error) {
    if (error instanceof SettingsPermissionError) return keepValues(fail(error.message), formData);
    throw error;
  }
  revalidatePath("/", "layout");
  return ok("Workspace renamed.");
}
