"use client";

import { Download, X } from "lucide-react";
import { ScanLeadButton } from "@/components/scans/scan-lead-button";
import { Button } from "@/components/ui/button";
import { MAX_BULK_SCAN } from "@/config/scan";

/** Actions for the selected leads: bulk scan and CSV export. */
export function LeadsBulkBar({
  count,
  scannableIds,
  onExport,
  onClear,
}: {
  count: number;
  scannableIds: string[];
  onExport: () => void;
  onClear: () => void;
}) {
  const scanIds = scannableIds.slice(0, MAX_BULK_SCAN);
  return (
    <div
      role="region"
      aria-label="Selected leads"
      className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-sm"
    >
      <span>
        <span className="num font-medium">{count}</span> selected
      </span>
      <div className="ml-auto flex flex-wrap items-center gap-2">
        {scanIds.length > 0 ? (
          <ScanLeadButton leadIds={scanIds} size="default">
            Scan {scanIds.length}
            {scannableIds.length > MAX_BULK_SCAN ? ` of ${scannableIds.length}` : ""}
          </ScanLeadButton>
        ) : null}
        <Button variant="outline" onClick={onExport}>
          <Download aria-hidden="true" />
          Export CSV
        </Button>
        <Button variant="ghost" onClick={onClear}>
          <X aria-hidden="true" />
          Clear
        </Button>
      </div>
    </div>
  );
}
