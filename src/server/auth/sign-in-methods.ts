import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { accounts } from "@/db/schema/accounts";
import { isSocialProvider, type SocialProvider } from "@/lib/sign-in/providers";

export type ConnectedProvider = {
  /** Better Auth's account row id, which unlinking takes. */
  accountId: string;
  provider: SocialProvider;
  connectedAt: Date;
};

/** The social providers connected to a user, oldest first. */
export async function getConnectedProviders(userId: string): Promise<ConnectedProvider[]> {
  const rows = await db
    .select({ id: accounts.id, providerId: accounts.providerId, createdAt: accounts.createdAt })
    .from(accounts)
    .where(eq(accounts.userId, userId))
    .orderBy(asc(accounts.createdAt));
  return rows.flatMap((row) =>
    isSocialProvider(row.providerId)
      ? [{ accountId: row.id, provider: row.providerId, connectedAt: row.createdAt }]
      : [],
  );
}
