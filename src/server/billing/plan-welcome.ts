import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema/users";
import { workspaces } from "@/db/schema/workspaces";
import { getPlan } from "@/config/plans";
import { routes } from "@/config/routes";
import { planWelcome } from "@/content/plan-welcome";
import { sendEmail } from "@/lib/email/send";
import { planWelcomeEmail } from "@/lib/email/templates/plan-welcome";
import { absoluteUrl } from "@/lib/seo/absolute-url";
import { getCreditBalance } from "@/server/credits/ledger";
import type { PaidPlanId } from "@/server/payments/types";

/**
 * Emails the buyer (or, when the order names nobody, the workspace owner) a
 * welcome to the plan they just bought. Sent once per order: callers only
 * call it for an order's first grant, and Resend drops a repeat with the
 * same key. Renewals get no welcome.
 */
export async function sendPlanWelcome(input: {
  workspaceId: string;
  orderId: string;
  buyerId: string | null;
  planId: PaidPlanId;
  /** Already formatted, e.g. "$49.00". */
  amount: string;
}): Promise<void> {
  const [workspace] = await db
    .select({ name: workspaces.name, ownerId: workspaces.ownerId })
    .from(workspaces)
    .where(eq(workspaces.id, input.workspaceId));
  if (!workspace) return;
  const [recipient] = await db
    .select({ name: users.name, email: users.email })
    .from(users)
    .where(eq(users.id, input.buyerId ?? workspace.ownerId));
  if (!recipient) return;

  const welcome = planWelcome(input.planId);
  const content = planWelcomeEmail({
    firstName: recipient.name.trim().split(/\s+/)[0] || null,
    workspaceName: workspace.name,
    welcome,
    amount: input.amount,
    credits: getPlan(input.planId).credits,
    balance: await getCreditBalance(input.workspaceId),
    stepUrls: [absoluteUrl(welcome.steps[0].href), absoluteUrl(welcome.steps[1].href)],
    billingUrl: absoluteUrl(routes.settingsBilling),
  });
  await sendEmail({
    to: recipient.email,
    content,
    tag: "plan_welcome",
    workspaceId: input.workspaceId,
    idempotencyKey: `plan-welcome:${input.orderId}`,
  });
}
