"use client";

import { Download, ExternalLink, FileText, RefreshCw, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { createReportAction, regeneratePreviewAction } from "@/app/(app)/leads/report-actions";
import { CopyButton } from "@/components/leads/copy-button";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type { ReportPreviewStatus } from "@/db/schema";
import { ReportBuilding } from "./report-building";

export type ReportPanelReport = {
  id: string;
  url: string;
  pdfUrl: string;
  previewStatus: ReportPreviewStatus;
  viewCount: number;
  /** Already formatted on the server, e.g. "3 hours ago". */
  lastViewed: string | null;
  /** The report was made from an older scan than the lead's latest. */
  outdated: boolean;
};

/** canRewrite: AI writing is on, so the redesign copy can be written again. */
type Props = { leadId: string; report: ReportPanelReport | null; canRewrite?: boolean };

/** Create, share and track the lead's audit report. */
export function ReportPanel({ leadId, report, canRewrite = false }: Props) {
  const router = useRouter();
  const [creating, startCreate] = useTransition();
  const [regenerating, startRegenerate] = useTransition();

  const create = () =>
    startCreate(async () => {
      const result = await createReportAction(leadId);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      if (result.created) {
        await navigator.clipboard?.writeText(result.url).catch(() => undefined);
        toast.success("Report created. The link is copied.");
      }
      router.refresh();
    });

  const regenerate = (rewrite: boolean) =>
    report &&
    startRegenerate(async () => {
      const result = await regeneratePreviewAction(report.id, rewrite);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(rewrite ? "Writing new redesign copy…" : "Drawing the redesign again…");
      router.refresh();
    });

  if (!report || report.outdated) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm text-muted-foreground">
          {report?.outdated
            ? "The site was scanned again since this report was made. Create a fresh report with the new results."
            : "A branded audit with the score, top issues, screenshots and a redesign preview. Share the link or the PDF."}
        </p>
        {creating ? (
          <ReportBuilding />
        ) : (
          <Button onClick={create} className="w-full">
            <FileText aria-hidden="true" />
            {report?.outdated ? "Create updated report" : "Create report"}
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="stagger-in flex flex-col gap-4">
      <div data-mobile-sticky-share="" className="flex items-center gap-2 rounded-md border bg-muted/40 py-1.5 pr-2 pl-3">
        <span className="min-w-0 flex-1 truncate font-mono text-xs" title={report.url}>
          {report.url.replace(/^https?:\/\//, "")}
        </span>
        <CopyButton value={report.url} label="report link" className="p-1" />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button asChild variant="outline" size="sm">
          <a href={report.url} target="_blank" rel="noopener noreferrer">
            <ExternalLink aria-hidden="true" />
            Open
          </a>
        </Button>
        <Button asChild variant="outline" size="sm">
          <a href={report.pdfUrl} download>
            <Download aria-hidden="true" />
            PDF
          </a>
        </Button>
      </div>

      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div className="flex flex-col gap-0.5">
          <dt className="text-xs text-muted-foreground">Views</dt>
          <dd className="num">{report.viewCount}</dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-xs text-muted-foreground">Last opened</dt>
          <dd>{report.lastViewed ?? "Not yet"}</dd>
        </div>
      </dl>

      <div className="flex flex-col gap-2 border-t pt-4">
        <p className="text-xs font-medium">Redesign preview</p>
        {report.previewStatus === "pending" ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
            <Spinner className="size-3.5" />
            Writing copy and drawing the preview…
          </p>
        ) : report.previewStatus === "failed" ? (
          <div className="flex flex-col gap-2" role="alert">
            <p className="text-sm text-muted-foreground">
              The preview couldn&apos;t be made. The report works without it.
            </p>
            <Button variant="outline" size="sm" onClick={() => regenerate(false)} disabled={regenerating}>
              {regenerating ? <Spinner /> : <RefreshCw aria-hidden="true" />}
              Try again
            </Button>
          </div>
        ) : canRewrite ? (
          <Button variant="ghost" size="sm" className="justify-start" onClick={() => regenerate(true)} disabled={regenerating}>
            {regenerating ? <Spinner /> : <Sparkles aria-hidden="true" />}
            Rewrite the redesign copy
          </Button>
        ) : (
          <p className="text-sm text-muted-foreground">Ready. It shows on the report next to their current homepage.</p>
        )}
      </div>
    </div>
  );
}
