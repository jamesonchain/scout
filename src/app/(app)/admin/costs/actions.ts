"use server";

import { revalidatePath } from "next/cache";
import { routes } from "@/config/routes";
import { type ActionResult, fail, invalid, ok } from "@/lib/action-result";
import { manualCostSchema } from "@/lib/validation/manual-cost";
import { fieldErrors } from "@/lib/validation/settings";
import { addManualCost, deleteManualCost } from "@/server/admin/costs";
import { getAdmin } from "@/server/admin/guard";

const NOT_ALLOWED = "Only admins can change costs.";

export async function addCostAction(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const admin = await getAdmin();
  if (!admin) return fail(NOT_ALLOWED);

  const today = new Date().toISOString().slice(0, 10);
  const parsed = manualCostSchema(today).safeParse({
    incurredOn: formData.get("incurredOn"),
    category: formData.get("category"),
    description: formData.get("description"),
    amount: formData.get("amount"),
  });
  if (!parsed.success) return invalid(fieldErrors(parsed.error));

  await addManualCost(parsed.data, admin.id);
  revalidatePath(routes.admin, "layout");
  return ok("Cost added.");
}

export async function deleteCostAction(id: string): Promise<ActionResult> {
  const admin = await getAdmin();
  if (!admin) return fail(NOT_ALLOWED);
  if (typeof id !== "string" || id.length > 40) return fail("That cost no longer exists.");

  const removed = await deleteManualCost(id, admin.id);
  revalidatePath(routes.admin, "layout");
  return removed ? ok("Cost removed.") : fail("That cost no longer exists.");
}
