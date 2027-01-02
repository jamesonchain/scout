import { Radar, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { LeadsTable } from "@/components/leads/leads-table";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/routes";
import { LowCreditsBanner } from "@/components/billing/low-credits-banner";
import { getRequestCreditSummary } from "@/server/credits/ledger";
import { listLeads } from "@/server/leads/queries";
import { listSavedViews } from "@/server/leads/views";
import { requireWorkspace } from "@/server/workspaces/current";

export const metadata: Metadata = { title: "Leads" };

export default async function LeadsPage() {
  const { workspace } = await requireWorkspace();
  const [rows, views, credits] = await Promise.all([listLeads(workspace.id), listSavedViews(workspace.id), getRequestCreditSummary(workspace.id)]);

  return (
    <Container size="wide" className="flex flex-col gap-6 py-8">
      <PageHeader help="leads"
        title="Leads"
        description="Every business your searches found. Scan a lead to audit its website and score it; the first scan of a lead uses 1 credit."
        actions={
          <Button asChild variant="outline" className="max-md:hidden">
            <Link href={routes.newSearch}>
              <Radar aria-hidden="true" />
              New search
            </Link>
          </Button>
        }
      />
      <LowCreditsBanner balance={credits.balance} />
      {rows.length === 0 ? (
        <EmptyState
          icon={Users}
          illustration="leads"
          title="No leads yet"
          festive={{
            title: "Nothing under the tree yet",
            description: "Run your first search. Every business it finds becomes a lead here.",
          }}
          description="Run a search to find local businesses. Every business it finds becomes a lead here."
          action={
            <Button asChild variant="brand">
              <Link href={routes.newSearch}>Run your first search</Link>
            </Button>
          }
        />
      ) : (
        <LeadsTable rows={rows} views={views} />
      )}
    </Container>
  );
}
