/** Overview widgets, in the order a new dashboard shows them. */
export const WIDGET_IDS = [
  "leads_found",
  "revenue_won",
  "pipeline_value",
  "credits_left",
  "top_opportunities",
  "next_steps_due",
  "reports_viewed",
  "recent_activity",
  "activity_chart",
] as const;
export type WidgetId = (typeof WIDGET_IDS)[number];

/** Small: a quarter of a wide screen. Medium: half. Large: the full width. Phones always show one column. */
export const WIDGET_SIZES = ["sm", "md", "lg"] as const;
export type WidgetSize = (typeof WIDGET_SIZES)[number];

export const WIDGET_SIZE_LABELS: Record<WidgetSize, string> = { sm: "Small", md: "Medium", lg: "Large" };

export type WidgetDefinition = { title: string; description: string; defaultSize: WidgetSize; sizes: readonly WidgetSize[] };

export const WIDGETS: Record<WidgetId, WidgetDefinition> = {
  leads_found: {
    title: "Leads found",
    description: "Leads in your workspace and how many arrived this month.",
    defaultSize: "sm",
    sizes: WIDGET_SIZES,
  },
  revenue_won: {
    title: "Revenue won",
    description: "The value of every deal you won.",
    defaultSize: "sm",
    sizes: WIDGET_SIZES,
  },
  pipeline_value: {
    title: "Pipeline value",
    description: "What your open deals are worth.",
    defaultSize: "sm",
    sizes: WIDGET_SIZES,
  },
  credits_left: {
    title: "Plan & credits",
    description: "Lead credits you can still spend.",
    defaultSize: "sm",
    sizes: WIDGET_SIZES,
  },
  top_opportunities: {
    title: "Top opportunities",
    description: "Scanned leads with the most room to improve.",
    defaultSize: "md",
    sizes: ["md", "lg"],
  },
  next_steps_due: {
    title: "Next steps due",
    description: "Deals with a next step due today or overdue.",
    defaultSize: "md",
    sizes: ["md", "lg"],
  },
  reports_viewed: {
    title: "Reports viewed",
    description: "How often prospects open your audit reports.",
    defaultSize: "md",
    sizes: WIDGET_SIZES,
  },
  recent_activity: {
    title: "Recent activity",
    description: "The latest scans, reports, replies and wins.",
    defaultSize: "md",
    sizes: ["md", "lg"],
  },
  activity_chart: {
    title: "Activity, last 30 days",
    description: "Searches, leads, scans and report views by day.",
    defaultSize: "lg",
    sizes: ["md", "lg"],
  },
};

/** The most widgets one dashboard holds: each at most once. */
export const MAX_WIDGETS = WIDGET_IDS.length;
