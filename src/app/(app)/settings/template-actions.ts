"use server";

import { revalidatePath } from "next/cache";
import { routes } from "@/config/routes";
import { TEMPLATE_IDS, type TemplateId } from "@/config/templates";
import { type ActionResult, fail, invalid, ok, keepValues } from "@/lib/action-result";
import { fieldErrors } from "@/lib/validation/settings";
import { templateEditSchema } from "@/lib/validation/templates";
import { resetWorkspaceTemplate, saveWorkspaceTemplate } from "@/server/outreach/templates";
import { requireWorkspace } from "@/server/workspaces/current";

function refresh() {
  revalidatePath(routes.settingsTemplates);
  revalidatePath("/leads", "layout");
}

/** Saves the workspace's own version of a template. Anyone in the workspace can, since everyone sends with them. */
export async function saveTemplateAction(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const subject = formData.get("subject");
  const parsed = templateEditSchema.safeParse({
    templateId: formData.get("templateId"),
    subject: typeof subject === "string" ? subject : null,
    body: String(formData.get("body") ?? ""),
  });
  if (!parsed.success) return keepValues(invalid(fieldErrors(parsed.error)), formData);

  const { user, workspace } = await requireWorkspace();
  await saveWorkspaceTemplate({ workspaceId: workspace.id, userId: user.id, edit: parsed.data });
  refresh();
  return ok("Template saved for your workspace.");
}

/** Restores Scout's default text for a template. */
export async function resetTemplateAction(templateId: string): Promise<ActionResult> {
  if (!(TEMPLATE_IDS as readonly string[]).includes(templateId)) return fail("That template doesn't exist.");
  const { user, workspace } = await requireWorkspace();
  await resetWorkspaceTemplate({ workspaceId: workspace.id, userId: user.id, templateId: templateId as TemplateId });
  refresh();
  return ok("Template reset to Scout's default.");
}
