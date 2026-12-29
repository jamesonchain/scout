import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { senderProfiles, users, workspaces } from "@/db/schema";
import { isSenderProfileComplete, type SenderProfile, senderWithDefaults } from "@/lib/outreach/sender";
import type { SenderPricingInput } from "@/lib/quotes/schema";
import type { SenderProfileInput } from "@/lib/validation/settings";
import { writeAudit } from "@/server/audit/log";

/** What the person saved, or null before they save anything. */
export async function getSavedSenderProfile(workspaceId: string, userId: string): Promise<SenderProfile | null> {
  const row = await db.query.senderProfiles.findFirst({
    where: and(eq(senderProfiles.workspaceId, workspaceId), eq(senderProfiles.userId, userId)),
    columns: { name: true, role: true, studioName: true, city: true, service: true, portfolioUrl: true, startingPrice: true, signature: true },
  });
  return row ?? null;
}

/** The profile templates sign with, gaps filled from the account and workspace, and whether it was filled in. */
export async function getSenderProfile(
  workspaceId: string,
  userId: string,
): Promise<{ profile: SenderProfile; complete: boolean }> {
  const [saved, [known]] = await Promise.all([
    getSavedSenderProfile(workspaceId, userId),
    db
      .select({ userName: users.name, serviceType: workspaces.serviceType, priceRange: workspaces.priceRange })
      .from(workspaces)
      .innerJoin(users, eq(users.id, userId))
      .where(eq(workspaces.id, workspaceId))
      .limit(1),
  ]);
  const fallback = { userName: null, serviceType: null, priceRange: null };
  return { profile: senderWithDefaults(saved, known ?? fallback), complete: isSenderProfileComplete(saved) };
}

/** Saves the person's own sender profile in this workspace. */
export async function saveSenderProfile(input: {
  workspaceId: string;
  userId: string;
  profile: SenderProfileInput;
  pricing: SenderPricingInput;
}): Promise<void> {
  const pricing = {
    hourlyRateCents: input.pricing.hourlyRate,
    currency: input.pricing.currency,
    minimumPriceCents: input.pricing.minimumPrice,
  };
  await db
    .insert(senderProfiles)
    .values({ workspaceId: input.workspaceId, userId: input.userId, ...input.profile, ...pricing })
    .onConflictDoUpdate({
      target: [senderProfiles.workspaceId, senderProfiles.userId],
      set: { ...input.profile, ...pricing, updatedAt: new Date() },
    });
  await writeAudit({ workspaceId: input.workspaceId, actorId: input.userId, action: "settings.sender_profile_updated" });
}
