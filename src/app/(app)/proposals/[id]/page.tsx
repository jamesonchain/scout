import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { ProposalEditor } from "@/components/proposals/proposal-editor";
import { routes } from "@/config/routes";
import { env } from "@/env";
import { effectiveStatus } from "@/lib/proposals/status";
import { getProposalForEdit } from "@/server/proposals/queries";
import { requireWorkspace } from "@/server/workspaces/current";

export const metadata: Metadata = { title: "Proposal" };

const longDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

export default async function ProposalPage({ params }: PageProps<"/proposals/[id]">) {
  const { id } = await params;
  const { workspace } = await requireWorkspace();
  const row = await getProposalForEdit(workspace.id, id);
  if (!row) notFound();

  const { proposal, business } = row;
  const status = effectiveStatus(proposal, new Date());

  return (
    <Container size="lg" className="flex flex-col gap-8 py-8">
      <div className="flex flex-col gap-4">
        <Link
          href={routes.pipeline}
          className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Pipeline
        </Link>
        <PageHeader
          title={`Proposal for ${business.name}`}
          description={
            <Link href={routes.lead(proposal.leadId)} className="hover:text-foreground hover:underline">
              {business.domain ?? "Open the lead"}
            </Link>
          }
        />
      </div>
      <ProposalEditor
        key={proposal.updatedAt.toISOString()}
        businessName={business.name}
        proposal={{
          id: proposal.id,
          status,
          title: proposal.title,
          summary: proposal.summary,
          scopeItems: proposal.scopeItems,
          timeline: proposal.timeline,
          terms: proposal.terms,
          validDays: proposal.validDays,
          publicUrl: new URL(routes.publicProposal(proposal.slug), env.NEXT_PUBLIC_APP_URL).toString(),
          sentOn: proposal.sentAt ? longDate.format(proposal.sentAt) : null,
          expiresOn: proposal.expiresAt ? longDate.format(proposal.expiresAt) : null,
          acceptedBy: proposal.acceptedByName,
          acceptedOn: proposal.acceptedAt ? longDate.format(proposal.acceptedAt) : null,
        }}
      />
    </Container>
  );
}
