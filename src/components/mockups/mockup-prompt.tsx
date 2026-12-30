import { ArrowRight, LayoutTemplate, ReceiptText } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/routes";
import type { MockupStep } from "@/lib/mockups/interest";
import { MoveToProposalButton } from "./move-to-proposal-button";

/**
 * The mockup step, promoted on the lead page once the lead has shown
 * interest: make one, share the one made, or (once shared) move to Proposal
 * and price the job. Before a reply, the mockup is only in the lead's menu.
 */
export function MockupPrompt({ leadId, step, atProposal }: { leadId: string; step: Exclude<MockupStep, null>; atProposal: boolean }) {
  const copy = {
    create: { title: "They're interested. Show them the idea", body: "Make a quick mockup of their homepage to share as a link or a PDF." },
    share: { title: "Your mockup is ready to share", body: "Send it as a link or a PDF; sharing logs it in the outreach log." },
    shared: { title: "Mockup shared. Next, send a proposal", body: "Move the lead to Proposal and price the job while the idea is fresh." },
  }[step];
  return (
    <section aria-labelledby="mockup-step" className="flex flex-col gap-3 rounded-lg border border-primary/30 bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <LayoutTemplate className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
        <div className="flex flex-col gap-0.5">
          <h2 id="mockup-step" className="text-sm font-medium">
            {copy.title}
          </h2>
          <p className="text-sm text-muted-foreground">{copy.body}</p>
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        {step === "shared" ? (
          <>
            {atProposal ? null : <MoveToProposalButton leadId={leadId} />}
            <Button asChild variant={atProposal ? "default" : "outline"}>
              <Link href={routes.leadQuote(leadId)}>
                <ReceiptText aria-hidden="true" />
                Price this job
              </Link>
            </Button>
          </>
        ) : (
          <Button asChild>
            <Link href={routes.leadMockup(leadId)}>
              {step === "create" ? "Create mockup" : "Share mockup"}
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        )}
      </div>
    </section>
  );
}
