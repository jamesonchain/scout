"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { LayoutTemplate } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { routes } from "@/config/routes";
import { mockupStep, showsInterest } from "@/lib/mockups/interest";
import { DealCard, type DealCardData } from "./deal-card";

type Props = {
  deal: DealCardData;
  stage: { id: string; key?: string; kind: "open" | "won" | "lost" };
  now: Date;
  onOpen: (dealId: string) => void;
  disabled?: boolean;
};

/** A deal card that can be dragged with a pointer or moved with the keyboard (Space, arrows, Space). */
export function SortableDealCard({ deal, stage, now, onOpen, disabled = false }: Props) {
  const stageId = stage.id;
  // Worked out from the column the card is in, so dragging it to Replied shows the action straight away.
  const step = deal.leadId
    ? mockupStep(
        showsInterest({ stageKey: stage.key ?? null, stageKind: stage.kind, log: [] }),
        deal.mockup && deal.mockup !== "none" ? { sharedAt: deal.mockup === "shared" ? new Date(0) : null } : null,
      )
    : null;
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: deal.id,
    data: { type: "deal", stageId },
    disabled,
    // Cards make room with a quick ease out rather than the default linear slide.
    transition: { duration: 200, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" },
  });
  // Space picks the card up; browsers also turn it into a click, which must not open the deal.
  const spacePressed = useRef(false);
  const { onKeyDown, ...pointerListeners } = listeners ?? {};

  return (
    <li ref={setNodeRef} data-return-id={deal.id} style={{ transform: CSS.Translate.toString(transform), transition }}>
      <DealCard
        ref={setActivatorNodeRef}
        data-return-focus=""
        deal={deal}
        now={now}
        placeholder={isDragging}
        {...attributes}
        {...pointerListeners}
        onKeyDown={(event) => {
          spacePressed.current = event.key === " ";
          onKeyDown?.(event);
        }}
        onClick={(event) => {
          if (event.detail === 0 && spacePressed.current) {
            spacePressed.current = false;
            return;
          }
          onOpen(deal.id);
        }}
        aria-roledescription="deal"
      />
      {/* Once the lead is interested: a mockup to show them. Beside the card, since the card itself is a button. */}
      {deal.leadId && (step === "create" || step === "share") && !isDragging ? (
        <Link
          href={routes.leadMockup(deal.leadId)}
          className="mt-1 inline-flex min-h-8 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-primary hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <LayoutTemplate className="size-3.5" aria-hidden="true" />
          {step === "create" ? "Create mockup" : "Share mockup"}
          <span className="sr-only"> for {deal.title}</span>
        </Link>
      ) : null}
    </li>
  );
}
