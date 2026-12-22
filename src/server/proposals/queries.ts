import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { brandingFor } from "@/lib/billing/branding";
import { db } from "@/db";
import { businesses, deals, leads, proposals, users, workspaces } from "@/db/schema";

/** A proposal with what the builder shows around it. */
export async function getProposalForEdit(workspaceId: string, proposalId: string) {
  const [row] = await db
    .select({ proposal: proposals, business: { name: businesses.name, domain: businesses.domain }, dealId: deals.id })
    .from(proposals)
    .innerJoin(deals, eq(deals.id, proposals.dealId))
    .innerJoin(leads, eq(leads.id, proposals.leadId))
    .innerJoin(businesses, eq(businesses.id, leads.businessId))
    .where(and(eq(proposals.id, proposalId), eq(proposals.workspaceId, workspaceId)))
    .limit(1);
  return row ?? null;
}

/** The deal's latest proposal, for the deal sheet. */
export async function getDealProposal(workspaceId: string, dealId: string) {
  return (
    (await db.query.proposals.findFirst({
      where: and(eq(proposals.workspaceId, workspaceId), eq(proposals.dealId, dealId)),
      orderBy: desc(proposals.createdAt),
      columns: { id: true, status: true, slug: true, totalCents: true, currency: true, expiresAt: true },
    })) ?? null
  );
}

/**
 * Everything the public accept page shows: the proposal, who it is for
 * and who it is from. Drafts are not public.
 */
export async function getPublicProposal(slug: string) {
  const [row] = await db
    .select({
      proposal: proposals,
      business: { name: businesses.name },
      workspace: {
        id: workspaces.id,
        name: workspaces.name,
        planId: workspaces.planId,
        ctaName: workspaces.ctaName,
        ctaPhotoUrl: workspaces.ctaPhotoUrl,
        bookingUrl: workspaces.bookingUrl,
        logoUrl: workspaces.logoUrl,
        brandColor: workspaces.brandColor,
        whiteLabel: workspaces.whiteLabel,
      },
      creator: { name: users.name, email: users.email, image: users.image },
    })
    .from(proposals)
    .innerJoin(leads, eq(leads.id, proposals.leadId))
    .innerJoin(businesses, eq(businesses.id, leads.businessId))
    .innerJoin(workspaces, eq(workspaces.id, proposals.workspaceId))
    .leftJoin(users, eq(users.id, proposals.createdById))
    .where(eq(proposals.slug, slug))
    .limit(1);
  if (!row || row.proposal.status === "draft") return null;

  const branding = brandingFor(row.workspace.planId, row.workspace.whiteLabel);
  return {
    ...row,
    sender: {
      name: row.workspace.ctaName?.trim() || row.creator?.name?.trim() || row.workspace.name,
      studio: row.workspace.name,
      photoUrl: row.workspace.ctaPhotoUrl ?? row.creator?.image ?? null,
      email: row.creator?.email ?? null,
      bookingUrl: row.workspace.bookingUrl,
    },
    ...branding,
  };
}

export type PublicProposal = NonNullable<Awaited<ReturnType<typeof getPublicProposal>>>;
