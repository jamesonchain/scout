"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { DealCard, type DealCardData } from "./deal-card";

type Props = { deal: DealCardData; stageId: string; now: Date; onOpen: (dealId: string) => void };

/** A deal card that can be dragged with a pointer or moved with the keyboard (Space, arrows, Space). */
export function SortableDealCard({ deal, stageId, now, onOpen }: Props) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: deal.id,
    data: { type: "deal", stageId },
  });

  return (
    <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }}>
      <DealCard
        ref={setActivatorNodeRef}
        deal={deal}
        now={now}
        placeholder={isDragging}
        onClick={() => onOpen(deal.id)}
        {...attributes}
        {...listeners}
        aria-roledescription="deal"
      />
    </li>
  );
}
