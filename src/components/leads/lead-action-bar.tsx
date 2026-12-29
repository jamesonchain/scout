"use client";

import { Kanban, MessageCircle, Phone, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { addToPipelineAction } from "@/app/(app)/pipeline/actions";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { routes } from "@/config/routes";
import { telUrl } from "@/lib/outreach/links";
import { cn } from "@/lib/utils";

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
  const count = (whatsapp ? 1 : 0) + (phone ? 1 : 0) + 1;

  return (
    <div
      data-lead-action-bar=""
      role="region"
      aria-label={`Actions for ${name}`}
      className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur supports-[backdrop-filter]:bg-background/80 md:hidden"
    >
      <div className={cn("grid gap-2", count === 3 ? "grid-cols-3" : count === 2 ? "grid-cols-2" : "grid-cols-1")}>
        {whatsapp ? (
          <Button asChild className="h-11">
            <a href={`https://wa.me/${whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer">
              <MessageCircle aria-hidden="true" />
              WhatsApp
            </a>
          </Button>
        ) : null}
        {phone ? (
          <Button asChild variant={whatsapp ? "outline" : "default"} className="h-11">
            <a href={telUrl(phone)}>
              <Phone aria-hidden="true" />
              Call
            </a>
          </Button>
        ) : null}
        {inPipeline ? (
          <Button asChild variant="outline" className="h-11">
            <Link href={routes.pipeline} aria-label="Open in pipeline">
              <Kanban aria-hidden="true" />
              Pipeline
            </Link>
          </Button>
        ) : (
          <Button
            variant="outline"
            className="h-11"
            aria-label="Add to pipeline"
            disabled={adding}
            onClick={() =>
              startAdd(async () => {
                const result = await addToPipelineAction(leadId);
                if (!result.ok) {
                  toast.error(result.error);
                  return;
                }
                toast.success("Added to the pipeline");
                router.refresh();
              })
            }
          >
            {adding ? <Spinner /> : <Plus aria-hidden="true" />}
            {count === 3 ? "Pipeline" : "Add to pipeline"}
          </Button>
        )}
      </div>
    </div>
  );
}
