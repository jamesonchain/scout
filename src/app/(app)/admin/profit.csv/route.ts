import type { NextRequest } from "next/server";
import { buildProfitCsv, profitCsvFilename } from "@/lib/admin/profit-csv";
import { profitWindow } from "@/lib/admin/profit";
import { getAdmin } from "@/server/admin/guard";
import { getProfitReport } from "@/server/admin/profit";
import { writeAudit } from "@/server/audit/log";

/**
 * Downloads the profit report as CSV for ?from=YYYY-MM-DD&to=YYYY-MM-DD
 * (default: the contest window). Orders, costs and the net profit summary,
 * with no customer names or emails. Admins only; a 404 for anyone else.
 */
export async function GET(request: NextRequest) {
  const admin = await getAdmin();
  if (!admin) return new Response("Not found", { status: 404 });

  const now = new Date();
  const params = request.nextUrl.searchParams;
  const window = profitWindow(params.get("from"), params.get("to"), now);
  const report = await getProfitReport(window);
  const csv = buildProfitCsv({ ...report, generatedAt: now });

  await writeAudit({
    action: "admin.profit_exported",
    actorId: admin.id,
    actorType: "admin",
    targetType: "profit_report",
    metadata: { from: window.from, to: window.to, orders: report.orders.length },
  });

  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${profitCsvFilename(window)}"`,
      "cache-control": "private, no-store",
    },
  });
}
