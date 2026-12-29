"use server";

import { revalidatePath } from "next/cache";
import { routes } from "@/config/routes";
import { type ActionResult, fail, invalid, ok, keepValues } from "@/lib/action-result";
import { senderPricingSchema } from "@/lib/quotes/schema";
import { fieldErrors, outreachSettingsSchema, senderProfileSchema } from "@/lib/validation/settings";
import { parseDoNotContact } from "@/lib/outreach/do-not-contact";
import { addDoNotContact, removeDoNotContact } from "@/server/outreach/do-not-contact";
import { saveSenderProfile } from "@/server/outreach/sender-profile";
import { canManageWorkspace, SettingsPermissionError, updateOutreachSettings } from "@/server/workspaces/settings";
import { requireWorkspace } from "@/server/workspaces/current";

export async function updateOutreachSettingsAction(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = outreachSettingsSchema.safeParse({
    priceRange: formData.get("priceRange") ?? "",
    senderAddress: formData.get("senderAddress") ?? "",
  });
  if (!parsed.success) return keepValues(invalid(fieldErrors(parsed.error)), formData);

  const { user, workspace, role } = await requireWorkspace();
  try {
    await updateOutreachSettings({ workspaceId: workspace.id, actor: { id: user.id, role }, ...parsed.data });
  } catch (error) {
    if (error instanceof SettingsPermissionError) return keepValues(fail(error.message), formData);
    throw error;
  }
  revalidatePath(routes.settingsOutreach);
  return ok("Outreach settings saved.");
}

/** Saves the signed in person's own sender profile, which templates sign with. Anyone in the workspace can. */
export async function updateSenderProfileAction(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const field = (name: string) => String(formData.get(name) ?? "");
  const parsed = senderProfileSchema.safeParse({
    name: field("name"),
    role: field("role"),
    studioName: field("studioName"),
    city: field("city"),
    service: field("service"),
    portfolioUrl: field("portfolioUrl"),
    startingPrice: field("startingPrice"),
    signature: field("signature"),
  });
  const pricing = senderPricingSchema.safeParse({
    hourlyRate: field("hourlyRate"),
    currency: field("currency"),
    minimumPrice: field("minimumPrice"),
  });
  if (!parsed.success || !pricing.success) {
    return keepValues(invalid({ ...(parsed.success ? {} : fieldErrors(parsed.error)), ...(pricing.success ? {} : fieldErrors(pricing.error)) }), formData);
  }

  const { user, workspace } = await requireWorkspace();
  await saveSenderProfile({ workspaceId: workspace.id, userId: user.id, profile: parsed.data, pricing: pricing.data });
  revalidatePath(routes.settingsOutreach);
  revalidatePath("/leads", "layout");
  return ok("Sender profile saved. Templates now sign with it.");
}

/** Adds an email, domain or phone number to the do not contact list. Anyone in the workspace can. */
export async function addDoNotContactAction(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const entry = parseDoNotContact(String(formData.get("value") ?? ""));
  if (!entry) return keepValues(invalid({ value: "Enter an email address, a website or email domain, or a phone number." }), formData);
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 200) || null;

  const { user, workspace } = await requireWorkspace();
  await addDoNotContact({ workspaceId: workspace.id, actorId: user.id, entry, reason });
  revalidatePath(routes.settingsOutreach);
  return ok(`${entry.value} won't be offered for outreach again.`);
}

/** Takes an entry off the list. Owners and admins only, so a request to stop is not undone by mistake. */
export async function removeDoNotContactAction(id: string): Promise<ActionResult> {
  const { user, workspace, role } = await requireWorkspace();
  if (!canManageWorkspace(role)) return fail("Only owners and admins can remove someone from the list.");
  const removed = await removeDoNotContact({ workspaceId: workspace.id, actorId: user.id, id });
  if (!removed) return fail("That entry is no longer on the list.");
  revalidatePath(routes.settingsOutreach);
  return ok("Removed from the list.");
}
