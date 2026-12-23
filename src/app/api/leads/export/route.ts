import { canExportLeads } from "@/config/plans";
import { crmCsvFilename, isCrmFormat, leadsToCrmCsv } from "@/lib/leads/crm-export";
import { getSession } from "@/server/auth/session";
import { writeAudit } from "@/server/audit/log";
import { listExportLeads } from "@/server/leads/export";
import { getCurrentWorkspace } from "@/server/workspaces/current";

const MAX_IDS = 2_000;

/**
 * Downloads the workspace's leads as a CSV for Google Sheets, HubSpot or
 * Pipedrive: ?format=sheets|hubspot|pipedrive, and optionally ?ids=a,b to
 * export only the chosen leads. Starter and above.
 */
export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return new Response("Sign in to export leads.", { status: 401 });

  const url = new URL(request.url);
  const format = url.searchParams.get("format");
  if (!isCrmFormat(format)) return new Response("Choose sheets, hubspot or pipedrive.", { status: 400 });
  const ids = url.searchParams.get("ids")?.split(",").filter(Boolean).slice(0, MAX_IDS) ?? null;

  const { workspace } = await getCurrentWorkspace(session.user);
  if (!canExportLeads(workspace.planId)) {
    return new Response("Lead exports come with Starter and above.", { status: 402 });
  }

  const rows = await listExportLeads(workspace.id, ids && ids.length > 0 ? ids : null);
  await writeAudit({
    action: "leads.exported",
    workspaceId: workspace.id,
    actorId: session.user.id,
    metadata: { format, count: rows.length },
  });
  return new Response(leadsToCrmCsv(format, rows), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${crmCsvFilename(format, new Date())}"`,
      "cache-control": "private, no-store",
    },
  });
}
