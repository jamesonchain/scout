import type { CategoryResult, IssueDraft, ScanInput } from "../types";
import { clampScore, megabytes, seconds } from "./weights";

/**
 * Speed comes straight from Lighthouse performance: 70% mobile, 30% desktop,
 * because most local searches happen on phones. Issues explain which part
 * of loading is slow, using Google's Core Web Vitals thresholds.
 */
export function scoreSpeed({ mobile, desktop }: ScanInput): CategoryResult {
  const m = mobile?.scores.performance ?? null;
  const d = desktop?.scores.performance ?? null;
  if (m === null && d === null) return { score: null, issues: [] };
  const score = m !== null && d !== null ? clampScore(m * 0.7 + d * 0.3) : clampScore((m ?? d) as number);

  const issues: IssueDraft[] = [];
  const metrics = mobile?.metrics ?? desktop?.metrics;
  const device = mobile ? "phones" : "desktop";

  if (m !== null && m < 50) {
    issues.push({
      code: "slow_on_mobile",
      category: "speed",
      severity: m < 25 ? "critical" : "high",
      title: "Slow on phones",
      description: `Google rates the site ${m}/100 for speed on mobile. Most visitors from a local search are on a phone, and many leave before a slow page finishes loading.`,
      fix: "Compress and resize images, remove unused plugins and scripts, and serve the site from a fast host with caching.",
      evidence: { performance: m },
    });
  }
  if (d !== null && d < 50) {
    issues.push({
      code: "slow_on_desktop",
      category: "speed",
      severity: "medium",
      title: "Slow on desktop",
      description: `Google rates the site ${d}/100 for speed on desktop computers.`,
      fix: "Reduce page weight and defer scripts that are not needed to show the first screen.",
      evidence: { performance: d },
    });
  }
  if (metrics?.lcpMs != null && metrics.lcpMs > 2500) {
    issues.push({
      code: "slow_main_content",
      category: "speed",
      severity: metrics.lcpMs > 4000 ? "high" : "medium",
      title: "Main content appears late",
      description: `The largest image or heading takes ${seconds(metrics.lcpMs)} to appear on ${device}. Google treats anything over 2.5s as slow.`,
      fix: "Serve the hero image in a modern format (WebP or AVIF) at the size it is shown, and preload it.",
      evidence: { lcpMs: metrics.lcpMs },
    });
  }
  if (metrics?.fcpMs != null && metrics.fcpMs > 3000) {
    issues.push({
      code: "slow_first_paint",
      category: "speed",
      severity: "medium",
      title: "Blank screen while loading",
      description: `Visitors see a blank screen for ${seconds(metrics.fcpMs)} before anything appears.`,
      fix: "Inline the critical styles, load fonts with font-display: swap, and defer scripts that block the page.",
      evidence: { fcpMs: metrics.fcpMs },
    });
  }
  if (metrics?.ttfbMs != null && metrics.ttfbMs > 800) {
    issues.push({
      code: "slow_server",
      category: "speed",
      severity: metrics.ttfbMs > 1800 ? "medium" : "low",
      title: "Slow server response",
      description: `The server takes ${seconds(metrics.ttfbMs)} to start sending the page.`,
      fix: "Turn on page caching or move to faster hosting with a CDN.",
      evidence: { ttfbMs: metrics.ttfbMs },
    });
  }
  if (metrics?.tbtMs != null && metrics.tbtMs > 600) {
    issues.push({
      code: "page_freezes",
      category: "speed",
      severity: "medium",
      title: "Page freezes while loading",
      description: `Scripts block taps and scrolling for ${seconds(metrics.tbtMs)} while the page loads.`,
      fix: "Remove unused scripts and load chat widgets, trackers and sliders after the page is ready.",
      evidence: { tbtMs: metrics.tbtMs },
    });
  }
  if (metrics?.cls != null && metrics.cls > 0.1) {
    issues.push({
      code: "layout_shift",
      category: "speed",
      severity: metrics.cls > 0.25 ? "medium" : "low",
      title: "Content jumps while loading",
      description: "Text and buttons move as images and ads load, so visitors tap the wrong thing.",
      fix: "Set width and height on images and embeds, and reserve space for banners.",
      evidence: { cls: Math.round(metrics.cls * 1000) / 1000 },
    });
  }
  if (metrics?.totalBytes != null && metrics.totalBytes > 3_000_000) {
    issues.push({
      code: "heavy_page",
      category: "speed",
      severity: metrics.totalBytes > 5_000_000 ? "medium" : "low",
      title: "Heavy page",
      description: `The home page downloads ${megabytes(metrics.totalBytes)}, which is slow and costly on mobile data.`,
      fix: "Compress images and video, and drop fonts and scripts the page does not use.",
      evidence: { totalBytes: metrics.totalBytes },
    });
  }
  return { score, issues };
}
