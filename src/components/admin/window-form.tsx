import { Download } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PROFIT_WINDOW_START } from "@/config/admin";
import type { ProfitWindow } from "@/lib/admin/profit";

/**
 * Picks the report's date range (a plain GET form, so the range lives in the
 * URL) and downloads the CSV for exactly what is on screen.
 */
export function WindowForm({ window, action, csvHref }: { window: ProfitWindow; action: string; csvHref?: string }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <form action={action} method="get" className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="from">From</Label>
          <Input id="from" name="from" type="date" defaultValue={window.from} min={PROFIT_WINDOW_START} className="w-40" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="to">To</Label>
          <Input id="to" name="to" type="date" defaultValue={window.to} className="w-40" />
        </div>
        <Button type="submit" variant="outline">
          Apply
        </Button>
        <Button asChild variant="ghost">
          <Link href={action}>Contest window</Link>
        </Button>
      </form>
      {csvHref ? (
        <Button asChild variant="outline">
          <a href={csvHref} download>
            <Download data-icon="inline-start" aria-hidden="true" />
            Export CSV
          </a>
        </Button>
      ) : null}
    </div>
  );
}
