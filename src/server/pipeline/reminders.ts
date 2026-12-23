import "server-only";
import * as Sentry from "@sentry/nextjs";
import { and, eq, inArray, isNotNull, isNull, lt, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { routes } from "@/config/routes";
import { db } from "@/db";
import { deals, pipelineStages, users, workspaces } from "@/db/schema";
import { env } from "@/env";
import { dealReminderEmail, type ReminderItem } from "@/lib/email/templates/deal-reminder";
import { nextStepDueMessage } from "@/lib/notifications/messages";
import { dueState } from "@/lib/pipeline/next-step";
import { deliverNotification, type NotifyDeps } from "@/server/notifications/deliver";
import { notifyDeps } from "@/server/notifications/notify";

const DAY_MS = 24 * 60 * 60 * 1000;
const owners = alias(users, "owner");
const shortDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

/**
 * Sends each deal owner one digest of their open deals whose next step is
 * due today or overdue, on the channels they chose for next steps, then
 * marks those deals reminded. Deals are claimed before sending, so
 * overlapping runs never send twice.
 */
export async function sendDueReminders(
  now: Date = new Date(),
  deps: NotifyDeps = notifyDeps,
): Promise<{ emails: number; deals: number }> {
  const endOfToday = new Date((Math.floor(now.getTime() / DAY_MS) + 1) * DAY_MS);

  const due = await db
    .select({
      id: deals.id,
      workspaceId: deals.workspaceId,
      title: deals.title,
      leadId: deals.leadId,
      nextStep: deals.nextStep,
      nextStepAt: deals.nextStepAt,
      email: sql<string | null>`coalesce(${users.email}, ${owners.email})`,
      userId: sql<string | null>`coalesce(${users.id}, ${owners.id})`,
    })
    .from(deals)
    .innerJoin(pipelineStages, eq(pipelineStages.id, deals.stageId))
    .innerJoin(workspaces, eq(workspaces.id, deals.workspaceId))
    .leftJoin(users, eq(users.id, deals.ownerId))
    .leftJoin(owners, eq(owners.id, workspaces.ownerId))
    .where(
      and(
        isNotNull(deals.nextStepAt),
        isNull(deals.reminderSentAt),
        lt(deals.nextStepAt, endOfToday),
        eq(pipelineStages.kind, "open"),
      ),
    )
    .limit(500);

  // One digest per person per workspace, so costs land on the right workspace.
  const byRecipient = new Map<string, { email: string; userId: string; workspaceId: string; deals: typeof due }>();
  for (const deal of due) {
    if (!deal.email || !deal.userId) continue;
    const key = `${deal.email}:${deal.workspaceId}`;
    const group = byRecipient.get(key) ?? { email: deal.email, userId: deal.userId, workspaceId: deal.workspaceId, deals: [] };
    group.deals.push(deal);
    byRecipient.set(key, group);
  }

  let emails = 0;
  let reminded = 0;
  const hour = now.toISOString().slice(0, 13);

  for (const group of byRecipient.values()) {
    const claimed = await db
      .update(deals)
      .set({ reminderSentAt: now })
      .where(and(inArray(deals.id, group.deals.map((d) => d.id)), isNull(deals.reminderSentAt)))
      .returning({ id: deals.id });
    const ids = new Set(claimed.map((c) => c.id));
    const items: ReminderItem[] = group.deals
      .filter((d) => ids.has(d.id))
      .map((d) => ({
        dealTitle: d.title,
        nextStep: d.nextStep,
        due:
          dueState(d.nextStepAt as Date, now) === "overdue"
            ? `Overdue since ${shortDate.format(d.nextStepAt as Date)}`
            : "Today",
        leadUrl: new URL(routes.lead(d.leadId), env.NEXT_PUBLIC_APP_URL).toString(),
      }));
    if (items.length === 0) continue;

    const pipelineUrl = new URL(routes.pipeline, env.NEXT_PUBLIC_APP_URL).toString();
    const sent = await deliverNotification(
      {
        type: "next_step_due",
        workspaceId: group.workspaceId,
        userIds: [group.userId],
        ...nextStepDueMessage({
          userId: group.userId,
          period: hour,
          deals: group.deals
            .filter((d) => ids.has(d.id))
            .map((d) => ({ businessName: d.title, nextStep: d.nextStep })),
        }),
        data: { dealIds: [...ids] },
        email: {
          build: () => dealReminderEmail({ items, pipelineUrl }),
          idempotencyKey: `deal-reminder:${group.workspaceId}:${hour}`,
        },
      },
      deps,
    ).catch((error: unknown) => {
      Sentry.captureException(error, { tags: { area: "deal_reminders" } });
      return null;
    });
    if (sent === null) {
      // Release the claim so the next run tries again.
      await db.update(deals).set({ reminderSentAt: null }).where(inArray(deals.id, [...ids]));
      continue;
    }
    if (sent.length > 0) emails += 1;
    reminded += items.length;
  }

  return { emails, deals: reminded };
}
