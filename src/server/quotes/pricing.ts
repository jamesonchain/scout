import "server-only";
import * as Sentry from "@sentry/nextjs";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { senderProfiles } from "@/db/schema";
import { currencyForCountry, isQuoteCurrency, type QuoteCurrency } from "@/lib/quotes/currency";
import type { SenderPricing } from "@/lib/quotes/quote";
import { matchTypedPlace } from "@/server/places/search";

/** The currency of the country of the city picked at onboarding: the person's own market. US dollars when unknown. */
export async function workspaceCurrency(city: string | null): Promise<QuoteCurrency> {
  if (!city?.trim()) return currencyForCountry(null);
  try {
    const place = await matchTypedPlace(city);
    return currencyForCountry(place?.countryCode ?? null);
  } catch (error) {
    Sentry.captureException(error, { tags: { area: "places" } });
    return currencyForCountry(null);
  }
}

/** The signed in person's rate, currency and minimum in this workspace. */
export async function getSenderPricing(workspace: { id: string; city: string | null }, userId: string): Promise<SenderPricing> {
  const row = await db.query.senderProfiles.findFirst({
    where: and(eq(senderProfiles.workspaceId, workspace.id), eq(senderProfiles.userId, userId)),
    columns: { hourlyRateCents: true, currency: true, minimumPriceCents: true },
  });
  const saved = isQuoteCurrency(row?.currency) ? row.currency : null;
  return {
    hourlyRateCents: row?.hourlyRateCents ?? null,
    currency: saved ?? (await workspaceCurrency(workspace.city)),
    currencySaved: saved !== null,
    minimumPriceCents: row?.minimumPriceCents ?? null,
  };
}
