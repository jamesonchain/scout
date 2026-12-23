import { eq } from "drizzle-orm";
import { db } from "@/db";
import { proposals } from "@/db/schema";
import { auth } from "@/lib/auth";
import { isLikelyBot } from "@/lib/bots";
import { clientIp } from "@/lib/rate-limit";
import { isReportSlug } from "@/lib/reports/slug";
import { recordProposalView } from "@/server/proposals/views";
import { consumeRateLimit } from "@/server/rate-limit";
import { isWorkspaceMember } from "@/server/reports/views";

const noContent = () => new Response(null, { status: 204 });

/**
 * Marks a proposal opened the first time a prospect reads it. Called by the
 * page once it is visible in a browser. Bots and the workspace's own
 * members are ignored. Always answers 204.
 */
export async function POST(request: Request, ctx: RouteContext<"/api/p/[slug]/view">) {
  const { slug } = await ctx.params;
  if (!isReportSlug(slug) || isLikelyBot(request.headers.get("user-agent"))) return noContent();
  if (!(await consumeRateLimit("publicView", clientIp(request.headers))).allowed) return noContent();

  const proposal = await db.query.proposals.findFirst({
    where: eq(proposals.slug, slug),
    columns: { id: true, workspaceId: true, status: true },
  });
  if (proposal?.status !== "sent") return noContent();

  const session = await auth.api.getSession({ headers: request.headers });
  if (session && (await isWorkspaceMember(proposal.workspaceId, session.user.id))) return noContent();

  await recordProposalView(proposal.id);
  return noContent();
}
