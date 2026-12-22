"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useRef } from "react";
import { DealCard, type DealCardData } from "./deal-card";

type Props = { deal: DealCardData; stageId: string; now: Date; onOpen: (dealId: string) => void };

/** A deal card that can be dragged with a pointer or moved with the keyboard (Space, arrows, Space). */
export function SortableDealCard({ deal, stageId, now, onOpen }: Props) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: deal.id,
    data: { type: "deal", stageId },
  });
  // Space picks the card up; browsers also turn it into a click, which must not open the deal.
  const spacePressed = useRef(false);
  const { onKeyDown, ...pointerListeners } = listeners ?? {};

  return (
    <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }}>
      <DealCard
        ref={setActivatorNodeRef}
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
    </li>
  );
}
