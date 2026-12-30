import * as Sentry from "@sentry/nextjs";
import { clientIp, rateLimitMessage } from "@/lib/rate-limit";
import { isReportSlug } from "@/lib/reports/slug";
import { slugify } from "@/lib/slug";
import { getPublicMockup } from "@/server/mockups/mockups";
import { renderMockupPdf } from "@/server/pdf/render-mockup";
import { consumeRateLimit } from "@/server/rate-limit";

/** Downloads a shared mockup as a PDF, rendered fresh so it matches the latest tweaks. */
export async function GET(request: Request, ctx: RouteContext<"/m/[slug]/pdf">) {
  const { slug } = await ctx.params;
  if (!isReportSlug(slug)) return new Response("Not found", { status: 404 });
  const limit = await consumeRateLimit("mockupPdf", clientIp(request.headers));
  if (!limit.allowed) {
    return new Response(rateLimitMessage(limit.retryAfterSeconds), { status: 429, headers: { "retry-after": String(limit.retryAfterSeconds) } });
  }
  const mockup = await getPublicMockup(slug);
  if (!mockup) return new Response("Not found", { status: 404 });

  let pdf: Uint8Array;
  try {
    pdf = await renderMockupPdf(mockup);
  } catch (error) {
    Sentry.captureException(error, { tags: { area: "mockup_pdf", mockupId: mockup.id } });
    return new Response("The PDF could not be created. Please try again.", { status: 500 });
  }
  const filename = `${slugify(mockup.facts.businessName, { maxLength: 40, fallback: "business" })}-homepage-mockup.pdf`;
  return new Response(pdf as BodyInit, {
    headers: {
      "content-type": "application/pdf",
      "content-length": String(pdf.byteLength),
      "content-disposition": `attachment; filename="${filename}"`,
      "cache-control": "private, no-store",
      "x-robots-tag": "noindex",
    },
  });
}
