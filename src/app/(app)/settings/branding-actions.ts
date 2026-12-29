"use server";

import { revalidatePath } from "next/cache";
import { type ActionResult, fail, invalid, ok, keepValues } from "@/lib/action-result";
import { brandingSettingsSchema, fieldErrors, whiteLabelSettingsSchema } from "@/lib/validation/settings";
import {
  SettingsPermissionError,
  WhiteLabelPlanError,
  updateBranding,
  updateWhiteLabel,
} from "@/server/workspaces/settings";
import { requireWorkspace } from "@/server/workspaces/current";

export async function updateBrandingAction(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = brandingSettingsSchema.safeParse({
    ctaName: formData.get("ctaName") ?? "",
    ctaPhotoUrl: formData.get("ctaPhotoUrl") ?? "",
    bookingUrl: formData.get("bookingUrl") ?? "",
  });
  if (!parsed.success) return keepValues(invalid(fieldErrors(parsed.error)), formData);

  const { user, workspace, role } = await requireWorkspace();
  try {
    await updateBranding({ workspaceId: workspace.id, actor: { id: user.id, role }, ...parsed.data });
  } catch (error) {
    if (error instanceof SettingsPermissionError) return keepValues(fail(error.message), formData);
    throw error;
  }
  revalidatePath("/settings/branding");
  return ok("Branding saved.");
}

export async function updateWhiteLabelAction(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = whiteLabelSettingsSchema.safeParse({
    logoUrl: formData.get("logoUrl") ?? "",
    brandColor: formData.get("brandColor") ?? "",
    whiteLabel: formData.get("whiteLabel") === "on",
  });
  if (!parsed.success) return keepValues(invalid(fieldErrors(parsed.error)), formData);

  const { user, workspace, role } = await requireWorkspace();
  try {
    await updateWhiteLabel({
      workspaceId: workspace.id,
      planId: workspace.planId,
      actor: { id: user.id, role },
      ...parsed.data,
    });
  } catch (error) {
    if (error instanceof SettingsPermissionError || error instanceof WhiteLabelPlanError) return keepValues(fail(error.message), formData);
    throw error;
  }
  revalidatePath("/settings/branding");
  return ok(parsed.data.whiteLabel ? "White label is on." : "Saved.");
}
