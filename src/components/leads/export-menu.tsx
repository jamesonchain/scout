"use client";

import { Download, Lock } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { routes } from "@/config/routes";
import { CRM_FORMATS, type CrmFormat } from "@/lib/leads/crm-export";

/**
 * Exports leads with their contacts, score, top issues and report link, in
 * the columns Google Sheets, HubSpot or Pipedrive expect. Posts a hidden
 * form, so a long list of chosen leads downloads without a page change.
 */
export function ExportMenu({
  leadIds,
  canExport,
  label = "Export",
  variant = "outline",
}: {
  /** Only these leads; null for every active lead. */
  leadIds: string[] | null;
  canExport: boolean;
  label?: string;
  variant?: "outline" | "default";
}) {
  const form = useRef<HTMLFormElement>(null);
  const formatInput = useRef<HTMLInputElement>(null);

  const download = (next: CrmFormat) => {
    if (!form.current || !formatInput.current) return;
    formatInput.current.value = next;
    form.current.requestSubmit();
  };

  return (
    <>
      <form ref={form} method="post" action="/api/leads/export" className="hidden">
        <input ref={formatInput} type="hidden" name="format" defaultValue="sheets" />
        {leadIds ? <input type="hidden" name="ids" value={leadIds.join(",")} /> : null}
      </form>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant={variant} disabled={leadIds?.length === 0}>
            <Download aria-hidden="true" />
            <span className="hidden sm:inline">{label}</span>
            <span className="sr-only sm:hidden">{label}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-72">
          <DropdownMenuLabel>Export as CSV for</DropdownMenuLabel>
          {(Object.entries(CRM_FORMATS) as [CrmFormat, (typeof CRM_FORMATS)[CrmFormat]][]).map(([id, meta]) => (
            <DropdownMenuItem key={id} disabled={!canExport} onSelect={() => download(id)} className="flex-col items-start gap-0.5">
              <span className="font-medium">{meta.label}</span>
              <span className="text-xs text-muted-foreground">{meta.description}</span>
            </DropdownMenuItem>
          ))}
          {!canExport ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href={routes.settingsBilling} className="gap-2">
                  <Lock aria-hidden="true" />
                  Exports come with Starter and above
                </Link>
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
