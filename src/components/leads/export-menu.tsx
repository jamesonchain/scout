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
import { exportAllowanceText } from "@/lib/leads/export-quota";

/**
 * Exports the pipeline's leads with their contacts, score, top issues and
 * report link, in the columns Google Sheets, HubSpot or Pipedrive expect,
 * up to the daily row allowance. Posts a hidden form, so the file
 * downloads without a page change.
 */
export function ExportMenu({
  canExport,
  pipelineLeads,
  rowsLeft,
  label = "Export",
  variant = "outline",
}: {
  canExport: boolean;
  /** Active leads in the pipeline: what an export contains. */
  pipelineLeads: number;
  /** Rows the workspace can still export today. */
  rowsLeft: number;
  label?: string;
  variant?: "outline" | "default";
}) {
  const allowed = canExport && rowsLeft > 0;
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
      </form>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant={variant} disabled={pipelineLeads === 0}>
            <Download aria-hidden="true" />
            <span className="hidden sm:inline">{label}</span>
            <span className="sr-only sm:hidden">{label}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-72">
          <DropdownMenuLabel className="flex flex-col gap-1">
            Export pipeline leads as CSV for
            <span className="text-xs font-normal text-muted-foreground">
              {exportAllowanceText({ pipelineLeads, rowsLeft })}
            </span>
          </DropdownMenuLabel>
          {(Object.entries(CRM_FORMATS) as [CrmFormat, (typeof CRM_FORMATS)[CrmFormat]][]).map(([id, meta]) => (
            <DropdownMenuItem key={id} disabled={!allowed} onSelect={() => download(id)} className="flex-col items-start gap-0.5">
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
