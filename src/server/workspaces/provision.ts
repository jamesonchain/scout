import "server-only";
import { asc, eq, sql } from "drizzle-orm";
import { getPlan } from "@/config/plans";
import { DEFAULT_PIPELINE_STAGES } from "@/config/pipeline";
import { db, type Transaction } from "@/db";
import { members } from "@/db/schema/members";
import { pipelineStages } from "@/db/schema/pipeline-stages";
import { users } from "@/db/schema/users";
import { workspaces } from "@/db/schema/workspaces";
import { writeAudit } from "@/server/audit/log";
import { grantCredits } from "@/server/credits/ledger";
import { newId } from "@/lib/id";
import { slugify } from "@/lib/slug";
import { defaultWorkspaceName } from "@/lib/workspace-name";

/** Finds a free workspace slug: "jane-s-workspace", then "jane-s-workspace-k3x9". */
async function uniqueSlug(tx: Transaction, name: string): Promise<string> {
  const base = slugify(name);
  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = attempt === 0 ? base : `${base}-${newId(undefined, 4).toLowerCase()}`;
    const [taken] = await tx
      .select({ id: workspaces.id })
      .from(workspaces)
      .where(eq(workspaces.slug, candidate))
      .limit(1);
    if (!taken) return candidate;
  }
  return `${base}-${newId(undefined, 10).toLowerCase()}`;
}

/**
 * Creates a user's first workspace in one transaction: the workspace, the
 * owner membership, the default pipeline stages and the free trial credits.
 * Concurrent calls for the same user are serialized with an advisory lock,
 * so parallel first requests share one workspace instead of racing.
 */
export async function provisionWorkspaceForUser(user: {
  id: string;
  email: string;
  name?: string | null;
}) {
  const trial = getPlan("trial");

  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`provision:${user.id}`}))`);
    const [existing] = await tx
      .select()
      .from(workspaces)
      .where(eq(workspaces.ownerId, user.id))
      .orderBy(asc(workspaces.createdAt))
      .limit(1);
    if (existing) return existing;

    const name = defaultWorkspaceName(user);
    const [workspace] = await tx
      .insert(workspaces)
      .values({ name, slug: await uniqueSlug(tx, name), ownerId: user.id })
      .returning();
    if (!workspace) throw new Error("Workspace insert returned no row");

    await tx.insert(members).values({
      workspaceId: workspace.id,
      userId: user.id,
      email: user.email.toLowerCase(),
      role: "owner",
      status: "active",
      joinedAt: new Date(),
    });

    await tx.insert(pipelineStages).values(
      DEFAULT_PIPELINE_STAGES.map((stage, position) => ({
        workspaceId: workspace.id,
        key: stage.key,
        name: stage.name,
        kind: stage.kind,
        position,
      })),
    );

    await grantCredits(
      {
        workspaceId: workspace.id,
        amount: trial.credits,
        reason: "trial_grant",
        idempotencyKey: `trial:${workspace.id}`,
        actorId: user.id,
        note: `${trial.name}: ${trial.credits} leads`,
      },
      tx,
    );

    await tx.update(users).set({ lastWorkspaceId: workspace.id }).where(eq(users.id, user.id));

    await writeAudit(
      {
        action: "workspace.created",
        workspaceId: workspace.id,
        actorId: user.id,
        targetType: "workspace",
        targetId: workspace.id,
      },
      tx,
    );

    return workspace;
  });
}
