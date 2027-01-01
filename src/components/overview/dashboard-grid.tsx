"use client";

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
} from "@dnd-kit/core";
import { rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, Check, EllipsisVertical, GripVertical, LayoutGrid, Plus, RotateCcw, Settings2, Trash2 } from "lucide-react";
import { useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useId, useRef, useState, useTransition, type CSSProperties, type ReactNode } from "react";
import { toast } from "sonner";
import { resetDashboardLayoutAction, saveDashboardLayoutAction } from "@/app/(app)/overview/actions";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { WIDGET_SIZE_LABELS, WIDGETS, type WidgetId, type WidgetSize } from "@/config/widgets";
import { routes } from "@/config/routes";
import {
  addWidget,
  hiddenWidgets,
  moveWidget,
  nudgeWidget,
  removeWidget,
  resizeWidget,
  sameLayout,
  type DashboardLayout,
} from "@/lib/dashboard/layout";
import { cn } from "@/lib/utils";

/** Columns a widget spans: phones always one, tablets two, wide screens four. */
const SPAN: Record<WidgetSize, string> = {
  sm: "",
  md: "sm:col-span-2",
  lg: "sm:col-span-2 lg:col-span-4",
};

const SAVE_DELAY_MS = 400;
const MOBILE_ORDER: Record<WidgetId, number> = {
  leads_found: 3,
  revenue_won: 4,
  pipeline_value: 5,
  credits_left: 2,
  top_opportunities: 8,
  next_steps_due: 9,
  reports_viewed: 10,
  recent_activity: 11,
  activity_chart: 12,
};

/**
 * The overview's widgets. Customize turns on editing: drag a widget by its
 * handle (or pick it up with Space and move it with the arrow keys), resize,
 * move or remove it from its menu, and add hidden widgets back. Changes show
 * at once and save in the background, per user.
 */
export function DashboardGrid({
  initialLayout,
  widgets,
}: {
  initialLayout: DashboardLayout;
  /** Each widget's content, rendered on the server. */
  widgets: Record<WidgetId, ReactNode>;
}) {
  const [layout, setLayout] = useState(initialLayout);
  const [editing, setEditing] = useState(false);
  const [, startTransition] = useTransition();
  const saved = useRef(initialLayout);
  const dndId = useId();
  const reduceMotion = useReducedMotion();

  // Save shortly after the last change, so a burst of moves is one write.
  useEffect(() => {
    if (sameLayout(layout, saved.current)) return;
    const timer = window.setTimeout(() => {
      const snapshot = layout;
      startTransition(async () => {
        const result = await saveDashboardLayoutAction(snapshot).catch(() => null);
        if (result?.ok) saved.current = snapshot;
        else toast.error("Your dashboard could not be saved. Please try again.");
      });
    }, SAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [layout]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space", "Enter"] },
    }),
  );

  const title = (id: unknown) => WIDGETS[id as WidgetId]?.title ?? "Widget";
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${title(active.id)}.`,
    onDragOver: ({ active, over }) => (over ? `${title(active.id)} is in the place of ${title(over.id)}.` : undefined),
    onDragEnd: ({ active, over }) =>
      over ? `${title(active.id)} dropped in the place of ${title(over.id)}.` : `${title(active.id)} was put back.`,
    onDragCancel: ({ active }) => `Moving ${title(active.id)} was cancelled.`,
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (over) setLayout((current) => moveWidget(current, active.id as WidgetId, over.id as WidgetId));
  };

  const hidden = hiddenWidgets(layout);
  const reset = () =>
    startTransition(async () => {
      const fresh = await resetDashboardLayoutAction().catch(() => null);
      if (!fresh) return void toast.error("Your dashboard could not be reset. Please try again.");
      saved.current = fresh;
      setLayout(fresh);
    });

  const addMenu = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" disabled={hidden.length === 0}>
          <Plus aria-hidden />
          Add widget
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        {hidden.map((id) => (
          <DropdownMenuItem key={id} onSelect={() => setLayout((current) => addWidget(current, id))}>
            <span className="flex flex-col">
              <span>{WIDGETS[id].title}</span>
              <span className="text-xs text-muted-foreground">{WIDGETS[id].description}</span>
            </span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <section aria-label="Dashboard" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-end gap-2">
        {editing ? (
          <>
            <p className="mr-auto text-xs text-muted-foreground">
              Drag widgets by their handle, or use each widget&rsquo;s menu to resize, move or remove it.
            </p>
            {addMenu}
            <Button variant="ghost" size="sm" onClick={reset}>
              <RotateCcw aria-hidden />
              Reset
            </Button>
            <Button size="sm" onClick={() => setEditing(false)}>
              <Check aria-hidden />
              Done
            </Button>
          </>
        ) : (
          <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
            <Settings2 aria-hidden />
            Customize
          </Button>
        )}
      </div>

      {layout.length === 0 ? (
        <EmptyState
          icon={LayoutGrid}
          title="Your dashboard is empty"
          description="Add the widgets you want to see first thing: leads, deals, credits and more."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setEditing(true);
                setLayout(addWidget([], "leads_found"));
              }}
            >
              <Plus aria-hidden />
              Add a widget
            </Button>
          }
        />
      ) : (
        <DndContext
          id={dndId}
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={onDragEnd}
          accessibility={{
            announcements,
            screenReaderInstructions: {
              draggable:
                "To move a widget, press Space. Use the arrow keys to move it, then press Space to drop it, or Escape to cancel.",
            },
          }}
        >
          <SortableContext items={layout.map((widget) => widget.id)} strategy={rectSortingStrategy}>
            <ul data-dashboard-grid="" className="stagger-on-nav grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-4 lg:grid-cols-4">
              {layout.map((widget, index) => (
                <SortableWidget
                  key={widget.id}
                  id={widget.id}
                  size={widget.size}
                  editing={editing}
                  first={index === 0}
                  last={index === layout.length - 1}
                  mobileOrder={MOBILE_ORDER[widget.id]}
                  reduceMotion={Boolean(reduceMotion)}
                  onResize={(size) => setLayout((current) => resizeWidget(current, widget.id, size))}
                  onNudge={(direction) => setLayout((current) => nudgeWidget(current, widget.id, direction))}
                  onRemove={() => setLayout((current) => removeWidget(current, widget.id))}
                >
                  {widgets[widget.id]}
                </SortableWidget>
              ))}
              <li
                data-mobile-order=""
                style={{ "--mobile-order": 7 } as CSSProperties}
                className="col-span-2 md:hidden"
              >
                <Button asChild variant="brand" className="mobile-primary-action">
                  <Link href={routes.newSearch}>
                    <Plus aria-hidden="true" />
                    Start a search
                  </Link>
                </Button>
              </li>
            </ul>
          </SortableContext>
        </DndContext>
      )}
    </section>
  );
}

function SortableWidget({
  id,
  size,
  editing,
  first,
  last,
  mobileOrder,
  reduceMotion,
  onResize,
  onNudge,
  onRemove,
  children,
}: {
  id: WidgetId;
  size: WidgetSize;
  editing: boolean;
  first: boolean;
  last: boolean;
  mobileOrder: number;
  reduceMotion: boolean;
  onResize: (size: WidgetSize) => void;
  onNudge: (direction: -1 | 1) => void;
  onRemove: () => void;
  children: ReactNode;
}) {
  const definition = WIDGETS[id];
  const headingId = useId();
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id,
    disabled: !editing,
  });

  return (
    <li
      ref={setNodeRef}
      style={{
        transform: CSS.Translate.toString(transform),
        transition: reduceMotion ? undefined : transition,
        "--mobile-order": mobileOrder,
      } as CSSProperties}
      data-mobile-order=""
      className={cn("min-w-0", SPAN[size], isDragging && "relative z-10")}
      data-widget={id}
    >
      <section
        aria-labelledby={headingId}
        className={cn(
          "card-hover flex h-full flex-col gap-4 rounded-xl border bg-card p-5 md:gap-3 md:rounded-lg md:p-4",
          editing && "border-dashed",
          isDragging && "shadow-lg ring-1 ring-foreground/10",
        )}
      >
        <div className="flex min-h-6 items-center justify-between gap-2">
          <h2 id={headingId} className="text-sm text-muted-foreground">
            {definition.title}
          </h2>
          {editing ? (
            <div className="-my-1 -mr-2 flex items-center">
              <Button
                ref={setActivatorNodeRef}
                variant="ghost"
                size="icon-sm"
                className="cursor-grab touch-none active:cursor-grabbing"
                aria-label={`Move ${definition.title}`}
                {...attributes}
                {...listeners}
              >
                <GripVertical aria-hidden />
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon-sm" aria-label={`${definition.title} options`}>
                    <EllipsisVertical aria-hidden />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuLabel>Size</DropdownMenuLabel>
                  <DropdownMenuRadioGroup value={size} onValueChange={(value) => onResize(value as WidgetSize)}>
                    {definition.sizes.map((option) => (
                      <DropdownMenuRadioItem key={option} value={option}>
                        {WIDGET_SIZE_LABELS[option]}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem disabled={first} onSelect={() => onNudge(-1)}>
                    <ArrowUp aria-hidden />
                    Move earlier
                  </DropdownMenuItem>
                  <DropdownMenuItem disabled={last} onSelect={() => onNudge(1)}>
                    <ArrowDown aria-hidden />
                    Move later
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onSelect={onRemove}>
                    <Trash2 aria-hidden />
                    Remove
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ) : null}
        </div>
        <div className="flex flex-1 flex-col">{children}</div>
      </section>
    </li>
  );
}
