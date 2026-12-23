"use client";

import { X } from "lucide-react";
import { ScanLeadButton } from "@/components/scans/scan-lead-button";
import { Button } from "@/components/ui/button";
import { MAX_BULK_SCAN } from "@/config/scan";
import { creditCostLabel } from "@/lib/credits/scan-cost";
import { ExportMenu } from "./export-menu";

/** Actions for the selected leads: bulk scan and CSV export. */
export function LeadsBulkBar({
  count,
  selectedIds,
  scannableIds,
  scanCost,
  canExport,
  onClear,
}: {
  count: number;
  selectedIds: string[];
  /** Selected leads with a website and no scan running, in selection order. */
  scannableIds: string[];
  /** Credits the scan of the first MAX_BULK_SCAN of those will take. */
  scanCost: number;
  canExport: boolean;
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
          <span id="bulk-scan-cost" className="text-xs text-muted-foreground">
            {creditCostLabel(scanCost)}
          </span>
        ) : null}
        {scanIds.length > 0 ? (
          <ScanLeadButton leadIds={scanIds} size="default" aria-describedby="bulk-scan-cost">
            Scan {scanIds.length}
            {scannableIds.length > MAX_BULK_SCAN ? ` of ${scannableIds.length}` : ""}
          </ScanLeadButton>
        ) : null}
        <ExportMenu leadIds={selectedIds} canExport={canExport} label="Export selected" />
        <Button variant="ghost" onClick={onClear}>
          <X aria-hidden="true" />
          Clear
        </Button>
      </div>
    </div>
  );
}
