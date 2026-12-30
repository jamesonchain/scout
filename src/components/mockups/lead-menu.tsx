"use client";

import { LayoutTemplate, MoreHorizontal, ReceiptText } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { routes } from "@/config/routes";

/** The lead page's menu: the mockup at any stage, and the quote builder. */
export function LeadMenu({ leadId, hasMockup }: { leadId: string; hasMockup: boolean }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon" aria-label="More actions">
          <MoreHorizontal aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        <DropdownMenuItem asChild>
          <Link href={routes.leadMockup(leadId)}>
            <LayoutTemplate aria-hidden="true" />
            {hasMockup ? "Open mockup" : "Create mockup"}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={routes.leadQuote(leadId)}>
            <ReceiptText aria-hidden="true" />
            Price this job
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
