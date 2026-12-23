"use server";

import { revalidatePath } from "next/cache";
import { routes } from "@/config/routes";
import { type ActionResult, fail, invalid, ok } from "@/lib/action-result";
import { fieldErrors, outreachSettingsSchema } from "@/lib/validation/settings";
import { SettingsPermissionError, updateOutreachSettings } from "@/server/workspaces/settings";
import { requireWorkspace } from "@/server/workspaces/current";

export async function updateOutreachSettingsAction(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = outreachSettingsSchema.safeParse({
    priceRange: formData.get("priceRange") ?? "",
    senderAddress: formData.get("senderAddress") ?? "",
  });
  if (!parsed.success) return invalid(fieldErrors(parsed.error));

  const { user, workspace, role } = await requireWorkspace();
  try {
    await updateOutreachSettings({ workspaceId: workspace.id, actor: { id: user.id, role }, ...parsed.data });
  } catch (error) {
    if (error instanceof SettingsPermissionError) return fail(error.message);
    throw error;
  }
  revalidatePath(routes.settingsOutreach);
  return ok("Outreach settings saved.");
}
