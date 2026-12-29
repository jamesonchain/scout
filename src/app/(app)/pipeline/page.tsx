import { Kanban } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { ExportMenu } from "@/components/leads/export-menu";
import { PageHeader } from "@/components/layout/page-header";
import { PipelineBoard } from "@/components/pipeline/pipeline-board";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { canExportLeads } from "@/config/plans";
import { routes } from "@/config/routes";
import { exportRowsLeft, startOfUtcDay } from "@/lib/leads/export-quota";
import { countPipelineLeads, exportedRowsSince } from "@/server/leads/export";
import { getPipeline } from "@/server/pipeline/queries";
import { requireWorkspace } from "@/server/workspaces/current";

export const metadata: Metadata = { title: "Pipeline" };

export default async function PipelinePage() {
  const { workspace } = await requireWorkspace();
  const now = new Date();
  const [{ stages, deals }, pipelineLeads, exportedToday] = await Promise.all([
    getPipeline(workspace.id),
    countPipelineLeads(workspace.id),
    exportedRowsSince(workspace.id, startOfUtcDay(now)),
  ]);

  return (
    <Container size="xl" className="flex min-h-0 flex-1 flex-col gap-6 py-8">
      <PageHeader
        help="pipeline"
        title="Pipeline"
        description="Every lead you are working, from first email to won. Drag a deal to move it."
        actions={
          <ExportMenu
            canExport={canExportLeads(workspace.planId)}
            pipelineLeads={pipelineLeads}
            rowsLeft={exportRowsLeft(exportedToday)}
          />
        }
      />
      {deals.length === 0 ? (
        <EmptyState
          icon={Kanban}
          illustration="pipeline"
          title="No deals yet"
          festive={{
            title: "Your pipeline's stocking is empty",
            description: "Open a lead and add it here. Start 2027 with deals already moving.",
          }}
          description="Open a lead and add it to the pipeline, or email it from Scout and it moves to Contacted for you."
          action={
            <Button asChild>
              <Link href={routes.leads}>Go to leads</Link>
            </Button>
          }
        />
      ) : (
        <PipelineBoard stages={stages} deals={deals} now={now} workspaceId={workspace.id} />
      )}
    </Container>
  );
}
