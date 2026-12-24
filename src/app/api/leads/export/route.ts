import { canExportLeads, LEAD_EXPORT_DAILY_LIMIT } from "@/config/plans";
import { crmCsvFilename, isCrmFormat, leadsToCrmCsv } from "@/lib/leads/crm-export";
import { exportRowsLeft, startOfUtcDay } from "@/lib/leads/export-quota";
import { getSession } from "@/server/auth/session";
import { writeAudit } from "@/server/audit/log";
import { exportedRowsSince, LEADS_EXPORTED, listExportLeads } from "@/server/leads/export";
import { getCurrentWorkspace } from "@/server/workspaces/current";

async function exportLeads(format: string | null): Promise<Response> {
  const session = await getSession();
  if (!session) return new Response("Sign in to export leads.", { status: 401 });
  if (!isCrmFormat(format)) return new Response("Choose sheets, hubspot or pipedrive.", { status: 400 });

  const { workspace } = await getCurrentWorkspace(session.user);
  if (!canExportLeads(workspace.planId)) {
    return new Response("Lead exports come with Starter and above.", { status: 402 });
  }

  const now = new Date();
  const left = exportRowsLeft(await exportedRowsSince(workspace.id, startOfUtcDay(now)));
  if (left === 0) {
    return new Response(`You can export ${LEAD_EXPORT_DAILY_LIMIT} leads a day. More rows are available after midnight UTC.`, {
      status: 429,
    });
  }
  const rows = await listExportLeads(workspace.id, left);
  await writeAudit({
    action: LEADS_EXPORTED,
    workspaceId: workspace.id,
    actorId: session.user.id,
    metadata: { format, count: rows.length },
  });
  return new Response(leadsToCrmCsv(format, rows), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${crmCsvFilename(format, now)}"`,
      "cache-control": "private, no-store",
    },
  });
}

/**
 * Downloads the leads in the workspace's pipeline as a CSV for Google
 * Sheets, HubSpot or Pipedrive (?format=sheets|hubspot|pipedrive), up to
 * LEAD_EXPORT_DAILY_LIMIT rows a day. Search results that were never added
 * to the pipeline are not exported. Starter and above.
 */
export async function GET(request: Request) {
  return exportLeads(new URL(request.url).searchParams.get("format"));
}

/** The same export from the export menu's form. */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  return exportLeads(form?.get("format")?.toString() ?? null);
}
