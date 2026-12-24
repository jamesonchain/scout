import { LEAD_EXPORT_DAILY_LIMIT } from "@/config/plans";

/** Midnight UTC at the start of `now`'s day: when the daily export allowance resets. */
export function startOfUtcDay(now: Date): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

/** Export rows still allowed today, given the rows already exported. Never below zero. */
export function exportRowsLeft(exportedToday: number, limit = LEAD_EXPORT_DAILY_LIMIT): number {
  return Math.max(0, limit - exportedToday);
}

/** The line shown with the export menu, e.g. "12 pipeline leads. 188 of 200 rows left today." */
export function exportAllowanceText({ pipelineLeads, rowsLeft }: { pipelineLeads: number; rowsLeft: number }): string {
  const leads = `${pipelineLeads} pipeline ${pipelineLeads === 1 ? "lead" : "leads"}`;
  if (rowsLeft === 0) return `${leads}. You've used today's ${LEAD_EXPORT_DAILY_LIMIT} rows; more at midnight UTC.`;
  return `${leads}. ${rowsLeft} of ${LEAD_EXPORT_DAILY_LIMIT} rows left today.`;
}
