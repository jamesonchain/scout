import { eq } from "drizzle-orm";
import { after } from "next/server";
import { REPORT_VIEW_DEDUPE_MS } from "@/config/reports";
import { db } from "@/db";
import { reports } from "@/db/schema";
import { auth } from "@/lib/auth";
import { isLikelyBot } from "@/lib/bots";
import { clientIp } from "@/lib/rate-limit";
import { isReportSlug } from "@/lib/reports/slug";
import { consumeRateLimit } from "@/server/rate-limit";
import { isWorkspaceMember, notifyReportOpened, recordReportView } from "@/server/reports/views";

const noContent = (headers?: HeadersInit) => new Response(null, { status: 204, headers });

/**
 * Counts a prospect's view of a report. Called by the report page after it
 * renders in a browser, so prefetches and most link scanners never reach
 * it. Bots, the workspace's own members and repeat views from the same
 * browser within 30 minutes are ignored. Always answers 204.
 */
export async function POST(request: Request, ctx: RouteContext<"/api/r/[slug]/view">) {
  const { slug } = await ctx.params;
  if (!isReportSlug(slug) || isLikelyBot(request.headers.get("user-agent"))) return noContent();
  // A script hitting this from one address cannot inflate view counts or spam the owner.
  if (!(await consumeRateLimit("publicView", clientIp(request.headers))).allowed) return noContent();

  const report = await db.query.reports.findFirst({
    where: eq(reports.slug, slug),
    columns: { id: true, workspaceId: true, isPublic: true },
  });
  if (!report?.isPublic) return noContent();

  const cookieName = `scout_rv_${report.id}`;
  if (request.headers.get("cookie")?.includes(`${cookieName}=`)) return noContent();

  const session = await auth.api.getSession({ headers: request.headers });
  if (session && (await isWorkspaceMember(report.workspaceId, session.user.id))) return noContent();

  const result = await recordReportView(report.id);
  if (result?.first) after(() => notifyReportOpened(report.id));

  const maxAge = Math.round(REPORT_VIEW_DEDUPE_MS / 1000);
  // Secure only over https, or browsers drop the cookie on local http and every reload counts.
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return noContent({
    "set-cookie": `${cookieName}=1; Max-Age=${maxAge}; Path=/api/r/${slug}; HttpOnly; SameSite=Lax${secure}`,
  });
}
