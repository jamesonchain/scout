import "server-only";
import { and, eq, gte, lt, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { leads } from "@/db/schema/leads";
import { orders } from "@/db/schema/orders";
import { reports } from "@/db/schema/reports";
import { searches } from "@/db/schema/searches";
import { users } from "@/db/schema/users";
import { workspaces } from "@/db/schema/workspaces";
import type { FunnelCounts } from "@/lib/admin/funnel";
import type { ProfitWindow } from "@/lib/admin/profit";

/** Users in the cohort who meet `condition` in a workspace they own. */
function usersWhere(condition: SQL) {
  return sql<number>`count(distinct ${users.id}) filter (where ${condition})`.mapWith(Number);
}

/**
 * The conversion funnel for people who signed up in the window: how many
 * went on to onboard, search, unlock a lead, make a report, have it opened
 * and pay. Each step counts users, through the workspaces they own.
 */
export async function getFunnelCounts(window: ProfitWindow): Promise<FunnelCounts> {
  const [row] = await db
    .select({
      signedUp: sql<number>`count(distinct ${users.id})`.mapWith(Number),
      onboarded: usersWhere(sql`${users.onboardingCompletedAt} is not null`),
      searched: usersWhere(sql`exists (select 1 from ${searches} where ${searches.workspaceId} = ${workspaces.id})`),
      unlockedLead: usersWhere(
        sql`exists (select 1 from ${leads} where ${leads.workspaceId} = ${workspaces.id} and ${leads.unlockedAt} is not null)`,
      ),
      createdReport: usersWhere(sql`exists (select 1 from ${reports} where ${reports.workspaceId} = ${workspaces.id})`),
      reportViewed: usersWhere(
        sql`exists (select 1 from ${reports} where ${reports.workspaceId} = ${workspaces.id} and ${reports.firstViewedAt} is not null)`,
      ),
      paid: usersWhere(
        sql`exists (select 1 from ${orders} where ${orders.workspaceId} = ${workspaces.id} and ${orders.status} in ('paid', 'partially_refunded', 'refunded'))`,
      ),
    })
    .from(users)
    .leftJoin(workspaces, eq(workspaces.ownerId, users.id))
    .where(and(gte(users.createdAt, window.start), lt(users.createdAt, window.end)));

  return row ?? { signedUp: 0, onboarded: 0, searched: 0, unlockedLead: 0, createdReport: 0, reportViewed: 0, paid: 0 };
}
