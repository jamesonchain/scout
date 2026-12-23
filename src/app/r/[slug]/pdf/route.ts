import * as Sentry from "@sentry/nextjs";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { reports } from "@/db/schema";
import { clientIp, rateLimitMessage } from "@/lib/rate-limit";
import { isReportSlug } from "@/lib/reports/slug";
import { slugify } from "@/lib/slug";
import { renderReportPdf } from "@/server/pdf/render-report";
import { consumeRateLimit } from "@/server/rate-limit";
import { getPublicReport } from "@/server/reports/queries";
import { getStorage } from "@/server/storage";

function pdfResponse(body: Uint8Array, businessName: string) {
  const filename = `${slugify(businessName, { maxLength: 40, fallback: "website" })}-website-audit.pdf`;
  return new Response(body as BodyInit, {
    headers: {
      "content-type": "application/pdf",
      "content-length": String(body.byteLength),
      "content-disposition": `attachment; filename="${filename}"`,
      "cache-control": "private, no-store",
      "x-robots-tag": "noindex",
    },
  });
}

/**
 * Downloads the report as a PDF. The first download renders and stores it;
 * later ones serve the stored file until the redesign preview changes.
 * While the preview is still being drawn, the PDF is rendered without it
 * and not stored.
 */
export async function GET(request: Request, ctx: RouteContext<"/r/[slug]/pdf">) {
  const { slug } = await ctx.params;
  if (!isReportSlug(slug)) return new Response("Not found", { status: 404 });
  // Rendering a PDF is heavy and the link is public: cap downloads per visitor.
  const limit = await consumeRateLimit("reportPdf", clientIp(request.headers));
  if (!limit.allowed) {
    return new Response(rateLimitMessage(limit.retryAfterSeconds), {
      status: 429,
      headers: { "retry-after": String(limit.retryAfterSeconds) },
    });
  }
  const report = await getPublicReport(slug);
  if (!report) return new Response("Not found", { status: 404 });

  const storage = getStorage();
  if (report.files.pdf) {
    const stored = await storage.get(report.files.pdf);
    if (stored) return pdfResponse(stored.body, report.business.name);
  }

  let pdf: Uint8Array;
  try {
    pdf = await renderReportPdf(report);
  } catch (error) {
    Sentry.captureException(error, { tags: { area: "report_pdf", reportId: report.id } });
    return new Response("The PDF could not be created. Please try again.", { status: 500 });
  }

  if (report.previewStatus !== "pending") {
    const key = `reports/${report.id}/report-${Date.now().toString(36)}.pdf`;
    try {
      await storage.put(key, pdf, "application/pdf");
      await db.update(reports).set({ pdfKey: key }).where(eq(reports.id, report.id));
    } catch (error) {
      Sentry.captureException(error, { level: "warning", tags: { area: "report_pdf", reportId: report.id } });
    }
  }
  return pdfResponse(pdf, report.business.name);
}
