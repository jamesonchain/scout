import "server-only";
import { Resvg } from "@resvg/resvg-js";
import { renderToBuffer } from "@react-pdf/renderer";
import { CATEGORY_ORDER, SCORE_CATEGORIES } from "@/config/score-categories";
import { routes } from "@/config/routes";
import { env } from "@/env";
import { clampScore } from "@/lib/score";
import { websiteHealth } from "@/lib/scores/website-health";
import { resolveReportTheme } from "@/lib/reports/theme";
import { fetchRemoteImage } from "@/server/images/remote-image";
import type { PublicReport } from "@/server/reports/queries";
import { getStorage } from "@/server/storage";
import { registerPdfFonts } from "./fonts";
import { ReportDocument, type ReportPdfData } from "./report-document";

type PdfImage = NonNullable<ReportPdfData["logo"]>;

function asPdfImage(bytes: Uint8Array, contentType: string): PdfImage | null {
  const data = Buffer.from(bytes);
  if (contentType === "image/png") return { data, format: "png" };
  if (contentType === "image/jpeg") return { data, format: "jpg" };
  if (contentType === "image/svg+xml") {
    // React PDF cannot draw SVG; rasterize logos at a print friendly width.
    try {
      const png = new Resvg(data, { fitTo: { mode: "width", value: 600 }, font: { loadSystemFonts: false } }).render().asPng();
      return { data: Buffer.from(png), format: "png" };
    } catch {
      return null;
    }
  }
  return null;
}

async function storedImage(key: string | null): Promise<PdfImage | null> {
  if (!key) return null;
  const file = await getStorage().get(key);
  return file ? asPdfImage(file.body, file.contentType) : null;
}

/** Renders a report to PDF bytes, loading screenshots, the redesign and the logo. */
export async function renderReportPdf(report: PublicReport): Promise<Uint8Array> {
  registerPdfFonts();
  const theme = resolveReportTheme(report.theme);

  const [logo, desktop, redesign] = await Promise.all([
    theme.logoUrl
      ? fetchRemoteImage(theme.logoUrl).then((img) => (img ? asPdfImage(img.bytes, img.contentType) : null))
      : null,
    storedImage(report.files.desktop),
    report.previewStatus === "ready" ? storedImage(report.files.redesign) : null,
  ]);

  const scores = report.scan.categoryScores;
  const data: ReportPdfData = {
    title: report.title,
    businessName: report.business.name,
    hostname: report.business.website ? new URL(report.business.website).hostname.replace(/^www\./, "") : null,
    auditedOn: (report.scan.completedAt ?? report.createdAt).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    }),
    health: websiteHealth(scores),
    categories: CATEGORY_ORDER.filter((c) => typeof scores[c] === "number").map((c) => ({
      label: SCORE_CATEGORIES[c].label,
      value: clampScore(scores[c] as number),
    })),
    issues: report.issues.map((issue) => ({ ...issue, category: SCORE_CATEGORIES[issue.category].label })),
    issueCount: report.issueCount,
    theme,
    logo,
    desktop,
    redesign,
    cta: { name: report.cta.name, bookingUrl: report.cta.bookingUrl },
    footer: {
      whiteLabel: report.whiteLabel,
      watermark: report.watermark,
      agencyName: report.cta.name ?? report.agency.name,
    },
    reportUrl: new URL(routes.report(report.slug), env.NEXT_PUBLIC_APP_URL).toString(),
  };

  return new Uint8Array(await renderToBuffer(<ReportDocument data={data} />));
}
