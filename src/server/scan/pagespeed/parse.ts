import { z } from "zod";
import type { PageSpeedResult } from "../types";

/** Binary audits Scout turns into issues when they fail. */
export const TRACKED_AUDITS = [
  "document-title",
  "meta-description",
  "image-alt",
  "color-contrast",
  "is-crawlable",
  "link-text",
  "html-has-lang",
  "button-name",
  "label",
  "target-size",
  "font-size",
  "is-on-https",
  "crawlable-anchors",
  "canonical",
  "http-status-code",
] as const;

const auditSchema = z.object({
  id: z.string(),
  title: z.string().default(""),
  score: z.number().nullable().optional(),
  scoreDisplayMode: z.string().optional(),
  displayValue: z.string().nullable().optional(),
  numericValue: z.number().nullable().optional(),
});

const responseSchema = z.object({
  lighthouseResult: z.object({
    finalDisplayedUrl: z.string().optional(),
    finalUrl: z.string().optional(),
    lighthouseVersion: z.string().optional(),
    runtimeError: z.object({ code: z.string(), message: z.string().optional() }).optional(),
    categories: z.record(z.string(), z.object({ score: z.number().nullable() })),
    audits: z.record(z.string(), auditSchema),
  }),
});

export class PageSpeedError extends Error {
  constructor(
    message: string,
    readonly code?: string,
  ) {
    super(message);
    this.name = "PageSpeedError";
  }
}

const toPercent = (score: number | null | undefined) =>
  typeof score === "number" ? Math.round(score * 100) : null;

/** Reduces a PageSpeed Insights v5 response to the fields Scout keeps. */
export function parsePageSpeed(body: unknown, strategy: "mobile" | "desktop"): PageSpeedResult {
  const parsed = responseSchema.safeParse(body);
  if (!parsed.success) throw new PageSpeedError("PageSpeed returned an unexpected response.");
  const lr = parsed.data.lighthouseResult;
  if (lr.runtimeError && lr.runtimeError.code !== "NO_ERROR") {
    throw new PageSpeedError(lr.runtimeError.message ?? "PageSpeed could not load the page.", lr.runtimeError.code);
  }
  const numeric = (id: string) => {
    const value = lr.audits[id]?.numericValue;
    return typeof value === "number" ? value : null;
  };
  const round = (value: number | null) => (value === null ? null : Math.round(value));

  return {
    strategy,
    finalUrl: lr.finalDisplayedUrl ?? lr.finalUrl ?? null,
    lighthouseVersion: lr.lighthouseVersion ?? null,
    scores: {
      performance: toPercent(lr.categories.performance?.score),
      accessibility: toPercent(lr.categories.accessibility?.score),
      bestPractices: toPercent(lr.categories["best-practices"]?.score),
      seo: toPercent(lr.categories.seo?.score),
    },
    metrics: {
      fcpMs: round(numeric("first-contentful-paint")),
      lcpMs: round(numeric("largest-contentful-paint")),
      tbtMs: round(numeric("total-blocking-time")),
      cls: numeric("cumulative-layout-shift"),
      speedIndexMs: round(numeric("speed-index")),
      ttfbMs: round(numeric("server-response-time")),
      totalBytes: round(numeric("total-byte-weight")),
    },
    failedAudits: TRACKED_AUDITS.flatMap((id) => {
      const audit = lr.audits[id];
      if (!audit || audit.scoreDisplayMode !== "binary" || audit.score !== 0) return [];
      return [{ id, title: audit.title, displayValue: audit.displayValue?.replace(/\u00a0/g, " ") ?? null }];
    }),
  };
}
