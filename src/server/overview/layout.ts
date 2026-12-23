import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { dashboardLayouts } from "@/db/schema";
import { DEFAULT_LAYOUT, parseLayout, type DashboardLayout } from "@/lib/dashboard/layout";

/** The user's overview widgets, or the default set when they never changed it. */
export async function getDashboardLayout(userId: string): Promise<DashboardLayout> {
  const [row] = await db
    .select({ widgets: dashboardLayouts.widgets })
    .from(dashboardLayouts)
    .where(eq(dashboardLayouts.userId, userId))
    .limit(1);
  return row ? parseLayout(row.widgets) : DEFAULT_LAYOUT;
}

export async function saveDashboardLayout(userId: string, layout: DashboardLayout): Promise<void> {
  const widgets = parseLayout(layout);
  await db
    .insert(dashboardLayouts)
    .values({ userId, widgets })
    .onConflictDoUpdate({ target: dashboardLayouts.userId, set: { widgets, updatedAt: new Date() } });
}

/** Back to the default set. */
export async function resetDashboardLayout(userId: string): Promise<void> {
  await db.delete(dashboardLayouts).where(eq(dashboardLayouts.userId, userId));
}
