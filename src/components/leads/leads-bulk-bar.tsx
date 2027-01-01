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
  onAdd,
  onExport,
}: {
  count: number;
  /** Selected leads with a website and no scan running, in selection order. */
  scannableIds: string[];
  /** Credits the scan of the first MAX_BULK_SCAN of those will take. */
  scanCost: number;
  onClear: () => void;
  onAdd: () => void | Promise<void>;
  onExport: () => void;
}) {
  const scanIds = scannableIds.slice(0, MAX_BULK_SCAN);
  return (
    <div
      role="region"
      aria-label="Selected leads"
      className="slide-up-in fixed inset-x-0 bottom-0 z-50 flex min-h-[calc(64px+env(safe-area-inset-bottom))] items-center gap-2 border-t bg-popover px-4 pt-2 pb-[calc(8px+env(safe-area-inset-bottom))] text-sm text-popover-foreground shadow-lg md:bottom-6 md:mx-auto md:min-h-0 md:w-fit md:max-w-[calc(100%-2rem)] md:rounded-xl md:border md:px-3 md:py-2"
    >
      <span>
        <span className="num font-medium">{count}</span> selected
      </span>
      <div className="ml-auto flex flex-wrap items-center gap-2">
        <Button variant="brand" onClick={onAdd} disabled={count === 0} className="min-h-12 md:hidden">
          Add to pipeline
        </Button>
        <Button variant="outline" onClick={onExport} disabled={count === 0} className="min-h-12 md:hidden">
          Export
        </Button>
        {scanIds.length > 0 ? (
          <span id="bulk-scan-cost" className="text-xs text-muted-foreground max-md:hidden">
            {creditCostLabel(scanCost)}
          </span>
        ) : null}
        {scanIds.length > 0 ? (
          <ScanLeadButton leadIds={scanIds} size="default" aria-describedby="bulk-scan-cost" className="max-md:hidden">
            Scan {scanIds.length}
            {scannableIds.length > MAX_BULK_SCAN ? ` of ${scannableIds.length}` : ""}
          </ScanLeadButton>
        ) : null}
        <Button variant="ghost" onClick={onClear} className="min-h-12">
          <X aria-hidden="true" />
          Clear
        </Button>
      </div>
    </div>
  );
}
