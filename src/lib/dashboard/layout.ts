import { WIDGET_IDS, WIDGETS, type WidgetId, type WidgetSize } from "@/config/widgets";

export type WidgetPlacement = { id: WidgetId; size: WidgetSize };
export type DashboardLayout = WidgetPlacement[];

export const DEFAULT_LAYOUT: DashboardLayout = WIDGET_IDS.map((id) => ({ id, size: WIDGETS[id].defaultSize }));

const isWidgetId = (value: unknown): value is WidgetId =>
  typeof value === "string" && (WIDGET_IDS as readonly string[]).includes(value);

/**
 * Reads a saved layout defensively: unknown widgets and repeats are dropped
 * and a size the widget can't take falls back to its default. Anything that
 * isn't a list gives the default layout; an empty list stays empty, since
 * the user removed everything on purpose.
 */
export function parseLayout(value: unknown): DashboardLayout {
  if (!Array.isArray(value)) return DEFAULT_LAYOUT;
  const seen = new Set<WidgetId>();
  const layout: DashboardLayout = [];
  for (const entry of value) {
    const id = (entry as { id?: unknown } | null)?.id;
    if (!isWidgetId(id) || seen.has(id)) continue;
    seen.add(id);
    const size = (entry as { size?: unknown }).size;
    const allowed = WIDGETS[id].sizes as readonly unknown[];
    layout.push({ id, size: allowed.includes(size) ? (size as WidgetSize) : WIDGETS[id].defaultSize });
  }
  return layout;
}

/** Widgets not on the dashboard, in their default order. */
export function hiddenWidgets(layout: DashboardLayout): WidgetId[] {
  const shown = new Set(layout.map((widget) => widget.id));
  return WIDGET_IDS.filter((id) => !shown.has(id));
}

/** Adds a widget at the end in its default size. Already shown widgets change nothing. */
export function addWidget(layout: DashboardLayout, id: WidgetId): DashboardLayout {
  if (layout.some((widget) => widget.id === id)) return layout;
  return [...layout, { id, size: WIDGETS[id].defaultSize }];
}

export function removeWidget(layout: DashboardLayout, id: WidgetId): DashboardLayout {
  return layout.filter((widget) => widget.id !== id);
}

/** Moves a widget to another widget's place, as a drag and drop does. */
export function moveWidget(layout: DashboardLayout, id: WidgetId, overId: WidgetId): DashboardLayout {
  const from = layout.findIndex((widget) => widget.id === id);
  const to = layout.findIndex((widget) => widget.id === overId);
  if (from === -1 || to === -1 || from === to) return layout;
  const next = [...layout];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved!);
  return next;
}

/** Moves a widget one place earlier (-1) or later (1), for buttons and keyboards. */
export function nudgeWidget(layout: DashboardLayout, id: WidgetId, direction: -1 | 1): DashboardLayout {
  const index = layout.findIndex((widget) => widget.id === id);
  const target = layout[index + direction];
  return index === -1 || !target ? layout : moveWidget(layout, id, target.id);
}

/** Changes a widget's size, if the widget can take it. */
export function resizeWidget(layout: DashboardLayout, id: WidgetId, size: WidgetSize): DashboardLayout {
  if (!WIDGETS[id].sizes.includes(size)) return layout;
  return layout.map((widget) => (widget.id === id ? { ...widget, size } : widget));
}

export function sameLayout(a: DashboardLayout, b: DashboardLayout): boolean {
  return a.length === b.length && a.every((widget, i) => widget.id === b[i]?.id && widget.size === b[i]?.size);
}
