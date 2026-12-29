"use client";

import { X } from "lucide-react";
import { ScanLeadButton } from "@/components/scans/scan-lead-button";
import { Button } from "@/components/ui/button";
import { MAX_BULK_SCAN } from "@/config/scan";
import { creditCostLabel } from "@/lib/credits/scan-cost";

/**
 * Actions for the selected leads: bulk scan. Exports live on the pipeline,
 * for leads being worked. It floats at the bottom of the screen, sliding up
 * when the first lead is selected, so it stays in reach while you scroll.
 */
export function LeadsBulkBar({
  count,
  scannableIds,
  scanCost,
  onClear,
}: {
  count: number;
  /** Selected leads with a website and no scan running, in selection order. */
  scannableIds: string[];
  /** Credits the scan of the first MAX_BULK_SCAN of those will take. */
  scanCost: number;
  onClear: () => void;
}) {
  const scanIds = scannableIds.slice(0, MAX_BULK_SCAN);
  return (
    <div
      role="region"
      aria-label="Selected leads"
      className="slide-up-in fixed inset-x-0 bottom-6 z-30 mx-auto flex w-fit max-w-[calc(100%-2rem)] flex-wrap items-center gap-2 rounded-xl border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-lg"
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
        <Button variant="ghost" onClick={onClear}>
          <X aria-hidden="true" />
          Clear
        </Button>
      </div>
    </div>
  );
}
