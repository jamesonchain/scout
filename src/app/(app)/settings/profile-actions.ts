"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { type ActionResult, invalid, ok } from "@/lib/action-result";
import { auth } from "@/lib/auth";
import { fieldErrors, profileSettingsSchema } from "@/lib/validation/settings";
import { requireUser } from "@/server/auth/session";

export async function updateProfileAction(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = profileSettingsSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) return invalid(fieldErrors(parsed.error));

  await requireUser();
  // Through Better Auth so the session cookie cache picks up the new name.
  await auth.api.updateUser({ body: { name: parsed.data.name }, headers: await headers() });
  revalidatePath("/", "layout");
  return ok("Profile saved.");
}
