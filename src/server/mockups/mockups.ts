import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { brandKits, businesses, leads, mockups, reports, type Mockup } from "@/db/schema";
import { newSlug } from "@/lib/id";
import { exampleMockup, layoutFor, redesignMockup } from "@/lib/mockups/design";
import { listingHours, listingPhoto, ratingSource } from "@/lib/mockups/listing";
import type { MockupContent, MockupFacts, MockupKind } from "@/lib/mockups/types";
import { redesignCopySchema } from "@/lib/reports/redesign-copy";
import { templateRedesignCopy } from "@/lib/reports/redesign-template";
import { slugify } from "@/lib/slug";
import { themeFromBrandKit } from "@/lib/reports/theme";
import { writeAudit } from "@/server/audit/log";
import { logOutreach } from "@/server/outreach/log";
import { getSenderProfile } from "@/server/outreach/sender-profile";
import type { OutreachChannelId } from "@/lib/validation/outreach-log";

/** Public mockup slug: the business name, then 12 random characters. */
export const mockupSlug = (name: string) => `${slugify(name, { maxLength: 32, fallback: "mockup" })}-${newSlug(12)}`;

/** The lead's mockup, if one was made. */
export async function getLeadMockup(workspaceId: string, leadId: string): Promise<Mockup | null> {
  const row = await db.query.mockups.findFirst({ where: and(eq(mockups.workspaceId, workspaceId), eq(mockups.leadId, leadId)) });
  return row ?? null;
}

/** A shared mockup by its public slug. */
export async function getPublicMockup(slug: string): Promise<Mockup | null> {
  const row = await db.query.mockups.findFirst({ where: eq(mockups.slug, slug) });
  return row ?? null;
}

type Sender = { name: string; studio: string | null };

/**
 * A first draft for a lead: from its redesign preview when it has a
 * website, else an example design from its listing. Not saved until the
 * user saves or shares it.
 */
export async function draftMockup(workspaceId: string, leadId: string, sender: Sender, niche: string | null = null) {
  const [row] = await db
    .select({ business: businesses })
    .from(leads)
    .innerJoin(businesses, eq(businesses.id, leads.businessId))
    .where(and(eq(leads.id, leadId), eq(leads.workspaceId, workspaceId)))
    .limit(1);
  if (!row) return null;
  const b = row.business;
  const [brand, report] = await Promise.all([
    db.query.brandKits.findFirst({ where: eq(brandKits.businessId, b.id) }),
    b.website
      ? db.query.reports.findFirst({
          where: and(eq(reports.workspaceId, workspaceId), eq(reports.leadId, leadId)),
          orderBy: (r, { desc }) => desc(r.createdAt),
          columns: { redesignCopy: true, theme: true },
        })
      : null,
  ]);

  const facts: MockupFacts = {
    businessName: b.name.trim(),
    category: b.category,
    city: b.city,
    address: b.address,
    phone: b.phone,
    hours: listingHours(b.raw),
    rating: b.rating,
    reviewCount: b.reviewCount,
    ratingSource: ratingSource(b.source),
    photoUrl: listingPhoto(b.raw),
    logoUrl: report?.theme?.logoUrl ?? brand?.logoUrl ?? null,
    website: b.website,
    senderName: sender.name,
    senderStudio: sender.studio,
  };
  const layout = layoutFor(b.category, niche);
  if (!b.website) return { kind: "example" as MockupKind, facts, content: exampleMockup(facts, layout) };

  const saved = redesignCopySchema.safeParse(report?.redesignCopy);
  const copy = saved.success ? saved.data : templateRedesignCopy({ businessName: facts.businessName, category: b.category, city: b.city });
  const theme = report?.theme ?? themeFromBrandKit(brand ? { colors: brand.colors, logoUrl: brand.logoUrl, iconUrl: brand.iconUrl } : null);
  return {
    kind: "redesign" as MockupKind,
    facts,
    content: redesignMockup(copy, { primary: theme.primary, accent: theme.accent ?? null }, facts, layout),
  };
}

/** Saves the user's version, making the mockup on the first save. */
export async function saveMockup(input: {
  workspaceId: string;
  leadId: string;
  actorId: string;
  content: MockupContent;
  draft: { kind: MockupKind; facts: MockupFacts };
}): Promise<Mockup> {
  const [saved] = await db
    .insert(mockups)
    .values({
      workspaceId: input.workspaceId,
      leadId: input.leadId,
      createdById: input.actorId,
      slug: mockupSlug(input.draft.facts.businessName),
      kind: input.draft.kind,
      facts: input.draft.facts,
      content: input.content,
    })
    .onConflictDoUpdate({ target: mockups.leadId, set: { content: input.content, updatedAt: new Date() } })
    .returning();
  return saved!;
}

/**
 * Records that the mockup was shared, as a link or a PDF: the first share
 * time on the mockup and an entry in the outreach log, so the follow up
 * reminder and the pipeline pick it up.
 */
export async function recordMockupShare(input: {
  workspaceId: string;
  leadId: string;
  actorId: string;
  mockupId: string;
  via: "link" | "pdf";
  channel: OutreachChannelId;
}) {
  await db
    .update(mockups)
    .set({ sharedAt: new Date() })
    .where(and(eq(mockups.id, input.mockupId), eq(mockups.workspaceId, input.workspaceId)));
  await logOutreach({
    workspaceId: input.workspaceId,
    leadId: input.leadId,
    actorId: input.actorId,
    entry: { channel: input.channel, status: "sent", note: input.via === "pdf" ? "Shared the mockup as a PDF" : "Shared the mockup link", followUpOn: null },
  });
  await writeAudit({
    action: "mockup.shared",
    workspaceId: input.workspaceId,
    actorId: input.actorId,
    targetType: "lead",
    targetId: input.leadId,
    metadata: { via: input.via },
  });
}

/** Who a mockup says made it: the name on reports (or the user's own), and their studio when set. */
export async function mockupSender(
  workspace: { id: string; name: string; ctaName: string | null },
  user: { id: string; name: string | null },
): Promise<Sender> {
  const { profile } = await getSenderProfile(workspace.id, user.id);
  return { name: workspace.ctaName?.trim() || profile.name?.trim() || user.name?.trim() || workspace.name, studio: profile.studioName?.trim() || null };
}
