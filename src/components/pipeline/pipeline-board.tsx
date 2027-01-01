"use client";

import {
  closestCorners,
  defaultDropAnimationSideEffects,
  DndContext,
  DragOverlay,
  type DropAnimation,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { moveDealAction } from "@/app/(app)/pipeline/actions";
import { ConfettiBurst } from "@/components/billing/confetti-burst";
import { celebrate } from "@/components/motion/celebration";
import { CountUp } from "@/components/motion/count-up";
import { useReturnPosition } from "@/hooks/use-return-position";
import { useIsMobile } from "@/hooks/use-mobile";
import { usePrefersReducedMotion } from "@/hooks/use-scene-active";
import { locate, moveCard, positionAfterMove, type Board } from "@/lib/pipeline/board";
import { cn } from "@/lib/utils";
import { DealCard } from "./deal-card";
import { DealProposalSection } from "./deal-proposal-section";
import { DealSheet, type SheetDeal } from "./deal-sheet";
import { PipelineColumn } from "./pipeline-column";

type Stage = { id: string; key?: string; name: string; kind: "open" | "won" | "lost" };

export type BoardDeal = SheetDeal & { position: number };

type Props = {
  stages: Stage[];
  deals: BoardDeal[];
  /** Today, from the server, so due dates read the same on both sides. */
  now: Date;
  /** For the one time first deal won celebration. */
  workspaceId: string;
};

/** The dropped card glides into place; the copy left behind fades back in under it. */
const dropAnimation: DropAnimation = {
  duration: 200,
  easing: "cubic-bezier(0.2, 0.7, 0.3, 1)",
  sideEffects: defaultDropAnimationSideEffects({ styles: { active: { opacity: "0.4" } } }),
};

function buildBoard(stages: Stage[], deals: BoardDeal[]): Board {
  const board: Board = Object.fromEntries(stages.map((s) => [s.id, [] as string[]]));
  for (const deal of [...deals].sort((a, b) => a.position - b.position)) board[deal.stageId]?.push(deal.id);
  return board;
}

const byId = (deals: BoardDeal[]) => Object.fromEntries(deals.map((d) => [d.id, d]));

/** The kanban board. Drag with a pointer, or focus a card and use Space and the arrow keys. */
export function PipelineBoard({ stages, deals: initialDeals, now, workspaceId }: Props) {
  const [source, setSource] = useState(initialDeals);
  const [deals, setDeals] = useState<Record<string, BoardDeal>>(() => byId(initialDeals));
  const [board, setBoard] = useState<Board>(() => buildBoard(stages, initialDeals));
  const [mobileStageId, setMobileStageId] = useState(() => stages.find((stage) => initialDeals.some((deal) => deal.stageId === stage.id))?.id ?? stages[0]?.id ?? "");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [overStage, setOverStage] = useState<string | null>(null);
  const [burst, setBurst] = useState<{ id: number; x: number; y: number } | null>(null);
  const reduceMotion = usePrefersReducedMotion();
  const isMobile = useIsMobile();
  const before = useRef<{ board: Board; stageId: string; index: number } | null>(null);
  const dndId = useId();
  // Back from a lead lands on the same board scroll, with the deal highlighted. The deal sheet closes when
  // the page is left, so coming back shows the board rather than a sheet left open.
  useReturnPosition({ list: "pipeline" });
  useLayoutEffect(() => () => setOpenId(null), []);

  // Fresh server data (after a refresh) replaces local state.
  if (initialDeals !== source) {
    setSource(initialDeals);
    setDeals(byId(initialDeals));
    setBoard(buildBoard(stages, initialDeals));
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space", "Enter"] },
    }),
  );

  const stageName = (id: string) => stages.find((s) => s.id === id)?.name ?? "a stage";
  const stageOf = (overId: string | number, current: Board) =>
    overId in current ? String(overId) : (locate(current, String(overId))?.stageId ?? null);

  /** Saves a card's new place, or puts everything back if the server refuses. */
  const commit = (dealId: string, next: Board, previous: Board) => {
    const at = locate(next, dealId);
    const deal = deals[dealId];
    if (!at || !deal) return;
    const positions = Object.fromEntries(Object.values(deals).map((d) => [d.id, d.position]));
    const position = positionAfterMove(next, dealId, positions);
    const stage = stages.find((s) => s.id === at.stageId);

    setDeals((d) => ({ ...d, [dealId]: { ...d[dealId], stageId: at.stageId, position } }));
    const won = stage?.kind === "won" && deal.stageId !== at.stageId;
    if (won) {
      // Confetti from the Won column's header; the first win ever also gets its celebration.
      const header = document.getElementById(`stage-${at.stageId}`)?.getBoundingClientRect();
      if (header) setBurst({ id: Date.now(), x: header.left + header.width / 2, y: header.bottom });
      const wonBefore = stages
        .filter((s) => s.kind === "won")
        .some((s) => (previous[s.id] ?? []).some((id) => id !== dealId));
      if (!wonBefore) celebrate("first-deal-won", workspaceId);
      if (deal.valueCents === 0) {
        toast("Deal won. Add its value so it counts as revenue.", {
          action: { label: "Add value", onClick: () => setOpenId(dealId) },
        });
      } else {
        toast.success(`${deal.title} won.`);
      }
    } else if (stage && deal.stageId !== at.stageId) {
      toast.success(`Moved to ${stage.name}.`);
    }

    void moveDealAction(dealId, at.stageId, position).then((result) => {
      if (result.ok) return;
      setBoard(previous);
      setDeals((d) => ({ ...d, [dealId]: deal }));
      toast.error(result.error);
    });
  };

  const onDragStart = ({ active }: DragStartEvent) => {
    const id = String(active.id);
    const at = locate(board, id);
    if (at) before.current = { board, ...at };
    setActiveId(id);
  };

  const onDragOver = ({ active, over }: DragOverEvent) => {
    setOverStage(over ? stageOf(over.id, board) : null);
    if (!over) return;
    const id = String(active.id);
    setBoard((current) => {
      const from = locate(current, id);
      const to = stageOf(over.id, current);
      if (!from || !to || from.stageId === to) return current;
      const overIndex = current[to].indexOf(String(over.id));
      return moveCard(current, id, to, overIndex === -1 ? current[to].length : overIndex);
    });
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    const id = String(active.id);
    const start = before.current;
    before.current = null;
    setActiveId(null);
    setOverStage(null);
    if (!over || !start) {
      if (start) setBoard(start.board);
      return;
    }
    const to = stageOf(over.id, board);
    if (!to) return;
    const overIndex = board[to].indexOf(String(over.id));
    const next = overIndex === -1 ? board : moveCard(board, id, to, overIndex);
    setBoard(next);
    const at = locate(next, id);
    if (at && (at.stageId !== start.stageId || at.index !== start.index)) commit(id, next, start.board);
  };

  const onDragCancel = () => {
    if (before.current) setBoard(before.current.board);
    before.current = null;
    setActiveId(null);
    setOverStage(null);
  };

  const moveFromSheet = (dealId: string, stageId: string) => {
    const previous = board;
    const next = moveCard(board, dealId, stageId, 0);
    setBoard(next);
    commit(dealId, next, previous);
  };

  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${deals[String(active.id)]?.title ?? "deal"}.`,
    onDragOver: ({ active, over }) =>
      over ? `${deals[String(active.id)]?.title ?? "Deal"} is over ${stageName(stageOf(over.id, board) ?? "")}.` : undefined,
    onDragEnd: ({ active, over }) =>
      over
        ? `${deals[String(active.id)]?.title ?? "Deal"} dropped in ${stageName(stageOf(over.id, board) ?? "")}.`
        : `${deals[String(active.id)]?.title ?? "Deal"} was dropped outside the board.`,
    onDragCancel: ({ active }) => `Moving ${deals[String(active.id)]?.title ?? "deal"} was cancelled.`,
  };

  const kindTotal = (kind: Stage["kind"]) =>
    stages
      .filter((s) => s.kind === kind)
      .flatMap((s) => board[s.id] ?? [])
      .reduce((sum, id) => sum + (deals[id]?.valueCents ?? 0), 0);

  const active = activeId ? deals[activeId] : null;
  const open = openId ? (deals[openId] ?? null) : null;

  return (
    <div data-drag-board="" className="flex min-h-0 flex-1 flex-col gap-4">
      <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
        <div className="flex items-baseline gap-2">
          <dt className="text-muted-foreground">Open pipeline</dt>
          <dd className="num font-medium">
            <CountUp value={kindTotal("open")} format="money" />
          </dd>
        </div>
        <div className="flex items-baseline gap-2">
          <dt className="text-muted-foreground">Won</dt>
          <dd className="num font-medium text-success">
            <CountUp value={kindTotal("won")} format="money" />
          </dd>
        </div>
      </dl>

      <DndContext
        id={dndId}
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={onDragCancel}
        accessibility={{
          announcements,
          screenReaderInstructions: {
            draggable:
              "To move a deal, press Space. Use the arrow keys to move it between stages and within a stage, then press Space to drop it, or Escape to cancel. Press Enter to open it.",
          },
        }}
      >
        <div
          data-return-scroll="board"
          className="-mx-4 hidden min-h-0 flex-1 items-start gap-3 overflow-x-auto px-4 pb-4 md:-mx-6 md:px-6 lg:-mx-8 lg:px-8 md:flex"
        >
          {stages.map((stage) => (
            <PipelineColumn
              key={stage.id}
              stage={stage}
              deals={(board[stage.id] ?? []).map((id) => deals[id]).filter(Boolean)}
              now={now}
              onOpen={setOpenId}
              highlighted={activeId !== null && overStage === stage.id}
              disabled={isMobile}
            />
          ))}
        </div>
        <div data-mobile-stage-picker="" className="flex min-w-0 flex-col gap-3 md:hidden">
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Pipeline stages">
            {stages.map((stage) => (
              <button
                key={stage.id}
                type="button"
                aria-pressed={mobileStageId === stage.id}
                onClick={() => setMobileStageId(stage.id)}
                className={cn(
                  "flex min-h-12 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium",
                  mobileStageId === stage.id ? "border-brand bg-brand-subtle text-foreground" : "bg-card text-muted-foreground",
                )}
              >
                {stage.name}
                <span className="num text-xs">{board[stage.id]?.length ?? 0}</span>
              </button>
            ))}
          </div>
          {stages.map((stage) =>
            stage.id === mobileStageId ? (
              <PipelineColumn
                key={stage.id}
                stage={stage}
                deals={(board[stage.id] ?? []).map((id) => deals[id]).filter(Boolean)}
                now={now}
                onOpen={setOpenId}
                disabled={!isMobile}
                className="w-full"
              />
            ) : null,
          )}
        </div>
        <DragOverlay dropAnimation={reduceMotion ? null : dropAnimation}>{active ? <DealCard deal={active} now={now} overlay /> : null}</DragOverlay>
      </DndContext>

      {burst ? <ConfettiBurst key={burst.id} origin={{ x: burst.x, y: burst.y }} small /> : null}
      <DealSheet
        deal={open}
        stages={stages}
        onOpenChange={(o) => !o && setOpenId(null)}
        onMove={moveFromSheet}
        onSaved={(id, values) => setDeals((d) => ({ ...d, [id]: { ...d[id], ...values } }))}
        onRemoved={(id) => {
          setBoard((b) => Object.fromEntries(Object.entries(b).map(([k, ids]) => [k, ids.filter((x) => x !== id)])));
          setDeals((d) => Object.fromEntries(Object.entries(d).filter(([key]) => key !== id)));
        }}
      >
        {open ? (
          <DealProposalSection dealId={open.id} proposalId={open.proposalId} proposalStatus={open.proposalStatus} />
        ) : null}
      </DealSheet>
    </div>
  );
}
