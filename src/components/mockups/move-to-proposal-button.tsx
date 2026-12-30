"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { moveToProposalAction } from "@/app/(app)/leads/mockup-actions";
import { Button } from "@/components/ui/button";

/** Moves the lead's deal to Proposal, adding it to the pipeline first if needed. */
export function MoveToProposalButton({ leadId }: { leadId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const result = await moveToProposalAction(leadId);
          if (!result.ok) return void toast.error(result.error);
          toast.success("Moved to Proposal.");
          router.refresh();
        })
      }
    >
      {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
      Move to Proposal
    </Button>
  );
}
