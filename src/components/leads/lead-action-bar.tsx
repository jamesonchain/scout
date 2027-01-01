"use client";

import { Ellipsis, Kanban, MessageCircle, Phone, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { addToPipelineAction } from "@/app/(app)/pipeline/actions";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import { routes } from "@/config/routes";
import { telUrl } from "@/lib/outreach/links";

/**
 * The lead page's main actions on phones, pinned to the bottom of the
 * screen above the home indicator: open a WhatsApp chat, call, and add the
 * lead to the pipeline (or open it there once it is). Hidden from 768px up,
 * where the same actions sit in the page.
 */
export function LeadActionBar({
  leadId,
  name,
  whatsapp,
  phone,
  inPipeline,
}: {
  leadId: string;
  name: string;
  /** An international number wa.me can open, or null. */
  whatsapp: string | null;
  /** A number to call, or null. */
  phone: string | null;
  inPipeline: boolean;
}) {
  const router = useRouter();
  const [adding, startAdd] = useTransition();
  const addToPipeline = () =>
    startAdd(async () => {
      const result = await addToPipelineAction(leadId);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Added to the pipeline");
      router.refresh();
    });

  return (
    <div
      data-lead-action-bar=""
      role="region"
      aria-label={`Actions for ${name}`}
      className="fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-30 border-t bg-background/95 px-4 pt-3 pb-3 backdrop-blur supports-[backdrop-filter]:bg-background/80 md:hidden"
    >
      <div className="flex items-center gap-2">
        <Button
          className="h-[52px] flex-1 rounded-xl"
          onClick={() => window.dispatchEvent(new Event("scout:lead-detail-contact"))}
        >
          <MessageCircle aria-hidden="true" />
          Send outreach
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon" aria-label="More lead actions" className="size-12 shrink-0 rounded-xl">
              <Ellipsis aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" side="top">
            {whatsapp ? (
              <DropdownMenuItem asChild>
                <a href={`https://wa.me/${whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer">
                  <MessageCircle aria-hidden="true" />
                  WhatsApp
                </a>
              </DropdownMenuItem>
            ) : null}
            {phone ? (
              <DropdownMenuItem asChild>
                <a href={telUrl(phone)}><Phone aria-hidden="true" />Call</a>
              </DropdownMenuItem>
            ) : null}
            {inPipeline ? (
              <DropdownMenuItem asChild>
                <Link href={routes.pipeline}><Kanban aria-hidden="true" />Open in pipeline</Link>
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem onSelect={addToPipeline} disabled={adding}>
                {adding ? <Spinner /> : <Plus aria-hidden="true" />}
                Add to pipeline
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
