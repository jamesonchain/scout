"use client";

import { ArrowUpRight, FilePlus2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { createProposalAction } from "@/app/(app)/proposals/actions";
import { ProposalStatusBadge } from "@/components/proposals/proposal-status-badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { routes } from "@/config/routes";
import type { ProposalStatus } from "@/lib/proposals/status";

type Props = { dealId: string; proposalId: string | null; proposalStatus: string | null };

/** The deal's proposal, or a button to start one. */
export function DealProposalSection({ dealId, proposalId, proposalStatus }: Props) {
  const router = useRouter();
  const [creating, startCreate] = useTransition();

  const create = () =>
    startCreate(async () => {
      const result = await createProposalAction(dealId);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      router.push(routes.proposal(result.id));
    });

  return (
    <section aria-labelledby="deal-proposal" className="flex flex-col gap-2 border-t pt-5">
      <h3 id="deal-proposal" className="text-sm font-medium">
        Proposal
      </h3>
      {proposalId && proposalStatus ? (
        <Link
          href={routes.proposal(proposalId)}
          className="flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm hover:bg-muted/50"
        >
          <span className="flex items-center gap-2">
            <ProposalStatusBadge status={proposalStatus as ProposalStatus} />
            Open proposal
          </span>
          <ArrowUpRight className="size-4 text-muted-foreground" aria-hidden="true" />
        </Link>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">Scope, price and terms with a page your client can accept.</p>
          <Button type="button" variant="outline" onClick={create} disabled={creating} className="w-fit">
            {creating ? <Spinner /> : <FilePlus2 aria-hidden="true" />}
            Create proposal
          </Button>
        </>
      )}
    </section>
  );
}
