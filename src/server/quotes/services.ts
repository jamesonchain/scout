import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { quoteServices } from "@/db/schema";
import type { SavedService } from "@/lib/quotes/quote";
import type { QuoteServiceInput } from "@/lib/quotes/schema";
import { writeAudit } from "@/server/audit/log";


/** The workspace's reusable line items, A to Z. */
export async function listQuoteServices(workspaceId: string): Promise<SavedService[]> {
  const rows = await db
    .select({ id: quoteServices.id, title: quoteServices.title, description: quoteServices.description, hours: quoteServices.hours, priceCents: quoteServices.priceCents })
    .from(quoteServices)
    .where(eq(quoteServices.workspaceId, workspaceId))
    .orderBy(asc(quoteServices.title));
  return rows.map((row) => ({ ...row, description: row.description ?? "" }));
}

/** Saves a line item for the whole workspace to reuse. */
export async function saveQuoteService(input: { workspaceId: string; userId: string; service: QuoteServiceInput }): Promise<SavedService> {
  const [row] = await db
    .insert(quoteServices)
    .values({
      workspaceId: input.workspaceId,
      createdById: input.userId,
      title: input.service.title,
      description: input.service.description || null,
      hours: input.service.hours,
      priceCents: input.service.priceCents,
    })
    .returning();
  await writeAudit({ workspaceId: input.workspaceId, actorId: input.userId, action: "settings.quote_service_saved", targetType: "quote_service", targetId: row!.id });
  return { id: row!.id, title: row!.title, description: row!.description ?? "", hours: row!.hours, priceCents: row!.priceCents };
}

export async function deleteQuoteService(input: { workspaceId: string; userId: string; serviceId: string }): Promise<boolean> {
  const deleted = await db
    .delete(quoteServices)
    .where(and(eq(quoteServices.id, input.serviceId), eq(quoteServices.workspaceId, input.workspaceId)))
    .returning({ id: quoteServices.id });
  if (deleted.length === 0) return false;
  await writeAudit({ workspaceId: input.workspaceId, actorId: input.userId, action: "settings.quote_service_deleted", targetType: "quote_service", targetId: input.serviceId });
  return true;
}
