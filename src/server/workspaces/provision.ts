import "server-only";
import { asc, eq, sql } from "drizzle-orm";
import { getPlan } from "@/config/plans";
import { DEFAULT_PIPELINE_STAGES } from "@/config/pipeline";
import { db, type Transaction } from "@/db";
import { members } from "@/db/schema/members";
import { pipelineStages } from "@/db/schema/pipeline-stages";
import { trialClaims } from "@/db/schema/trial-claims";
import { users } from "@/db/schema/users";
import { workspaces } from "@/db/schema/workspaces";
import { writeAudit } from "@/server/audit/log";
import { grantCredits } from "@/server/credits/ledger";
import { normalizeEmail } from "@/lib/abuse/email";
import { newId } from "@/lib/id";
import { slugify } from "@/lib/slug";
import { defaultWorkspaceName } from "@/lib/workspace-name";

function slugCandidate(base: string, attempt: number): string {
  if (attempt === 0) return base;
  return `${base}-${newId(undefined, attempt < 5 ? 4 : 10).toLowerCase()}`;
}

/**
 * Inserts the workspace under the first free slug: "jane-s-workspace", then
 * "jane-s-workspace-k3x9". A clash is resolved by the insert itself (on
 * conflict do nothing), so two people with the same name signing up at the
 * same moment both get a workspace instead of one failing on the unique slug.
 */
async function insertWorkspace(tx: Transaction, name: string, ownerId: string) {
  const base = slugify(name);
  for (let attempt = 0; attempt < 6; attempt++) {
    const [workspace] = await tx
      .insert(workspaces)
      .values({ name, slug: slugCandidate(base, attempt), ownerId })
      .onConflictDoNothing({ target: workspaces.slug })
      .returning();
    if (workspace) return workspace;
  }
  throw new Error("Could not find a free workspace slug");
}

/**
 * Claims the free trial for this inbox. False when another account with the
 * same normalized address (e.g. jane+2@ or j.ane@gmail) already had it.
 */
async function claimTrial(tx: Transaction, user: { id: string; email: string }): Promise<boolean> {
  const [claim] = await tx
    .insert(trialClaims)
    .values({ normalizedEmail: normalizeEmail(user.email), userId: user.id })
    .onConflictDoNothing()
    .returning({ normalizedEmail: trialClaims.normalizedEmail });
  return Boolean(claim);
}

/**
 * Creates a user's first workspace in one transaction: the workspace, the
 * owner membership, the default pipeline stages and the free trial credits
 * (once per inbox: a repeat sign up gets a workspace but no free leads).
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
    const workspace = await insertWorkspace(tx, name, user.id);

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

    if (await claimTrial(tx, user)) {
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
    } else {
      await writeAudit(
        {
          action: "trial.already_claimed",
          workspaceId: workspace.id,
          actorId: user.id,
          targetType: "workspace",
          targetId: workspace.id,
        },
        tx,
      );
    }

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
