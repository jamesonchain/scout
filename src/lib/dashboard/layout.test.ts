import { describe, expect, it } from "vitest";
import { WIDGET_IDS } from "@/config/widgets";
import {
  addWidget,
  DEFAULT_LAYOUT,
  hiddenWidgets,
  moveWidget,
  nudgeWidget,
  parseLayout,
  removeWidget,
  resizeWidget,
  sameLayout,
  type DashboardLayout,
} from "./layout";

const small: DashboardLayout = [
  { id: "leads_found", size: "sm" },
  { id: "revenue_won", size: "sm" },
  { id: "top_opportunities", size: "md" },
];

describe("DEFAULT_LAYOUT", () => {
  it("shows every widget once in its default size", () => {
    expect(DEFAULT_LAYOUT.map((widget) => widget.id)).toEqual([...WIDGET_IDS]);
    expect(DEFAULT_LAYOUT.find((widget) => widget.id === "activity_chart")?.size).toBe("lg");
  });
});

describe("parseLayout", () => {
  it("keeps a valid layout as it is", () => {
    expect(parseLayout(small)).toEqual(small);
  });

  it("falls back to the default for anything that isn't a list", () => {
    expect(parseLayout(null)).toBe(DEFAULT_LAYOUT);
    expect(parseLayout({ widgets: [] })).toBe(DEFAULT_LAYOUT);
  });

  it("keeps an empty dashboard empty", () => {
    expect(parseLayout([])).toEqual([]);
  });

  it("drops unknown widgets, repeats and junk", () => {
    expect(
      parseLayout([{ id: "weather", size: "sm" }, null, "x", { id: "leads_found", size: "sm" }, { id: "leads_found", size: "lg" }]),
    ).toEqual([{ id: "leads_found", size: "sm" }]);
  });

  it("gives a widget its default size when the saved one doesn't fit it", () => {
    expect(parseLayout([{ id: "top_opportunities", size: "sm" }, { id: "credits_left", size: "huge" }])).toEqual([
      { id: "top_opportunities", size: "md" },
      { id: "credits_left", size: "sm" },
    ]);
  });
});

describe("adding and removing", () => {
  it("lists hidden widgets in their default order", () => {
    expect(hiddenWidgets(small)).toEqual(WIDGET_IDS.filter((id) => !["leads_found", "revenue_won", "top_opportunities"].includes(id)));
  });

  it("adds a widget at the end in its default size, once", () => {
    const added = addWidget(small, "activity_chart");
    expect(added.at(-1)).toEqual({ id: "activity_chart", size: "lg" });
    expect(addWidget(added, "activity_chart")).toBe(added);
  });

  it("removes a widget", () => {
    expect(removeWidget(small, "revenue_won").map((widget) => widget.id)).toEqual(["leads_found", "top_opportunities"]);
  });
});

describe("reordering", () => {
  it("moves a widget to another's place, both ways", () => {
    expect(moveWidget(small, "top_opportunities", "leads_found").map((w) => w.id)).toEqual([
      "top_opportunities",
      "leads_found",
      "revenue_won",
    ]);
    expect(moveWidget(small, "leads_found", "top_opportunities").map((w) => w.id)).toEqual([
      "revenue_won",
      "top_opportunities",
      "leads_found",
    ]);
  });

  it("changes nothing for unknown widgets or the same place", () => {
    expect(moveWidget(small, "leads_found", "leads_found")).toBe(small);
    expect(moveWidget(small, "credits_left", "leads_found")).toBe(small);
  });

  it("nudges one place and stops at the ends", () => {
    expect(nudgeWidget(small, "revenue_won", -1).map((w) => w.id)).toEqual([
      "revenue_won",
      "leads_found",
      "top_opportunities",
    ]);
    expect(nudgeWidget(small, "leads_found", -1)).toBe(small);
    expect(nudgeWidget(small, "top_opportunities", 1)).toBe(small);
  });
});

describe("resizeWidget", () => {
  it("resizes to a size the widget allows", () => {
    expect(resizeWidget(small, "leads_found", "lg")[0]).toEqual({ id: "leads_found", size: "lg" });
  });

  it("refuses a size the widget can't take", () => {
    expect(resizeWidget(small, "top_opportunities", "sm")).toBe(small);
  });
});

describe("sameLayout", () => {
  it("compares order and sizes", () => {
    expect(sameLayout(small, [...small])).toBe(true);
    expect(sameLayout(small, resizeWidget(small, "leads_found", "md"))).toBe(false);
    expect(sameLayout(small, small.slice(1))).toBe(false);
  });
});
