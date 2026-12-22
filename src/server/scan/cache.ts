import { SCAN_STALE_AFTER_MS } from "@/config/scan";

export type ExistingScan = {
  status: "queued" | "running" | "completed" | "failed";
  createdAt: Date;
  expiresAt: Date | null;
};

/**
 * Decides whether a lead can use an existing scan of its domain:
 * "reuse" a completed scan that has not expired, "join" one that is still
 * in progress, or start a "new" one. Scans are shared across workspaces, so
 * the 14-day cache saves paid calls for every lead on the same domain.
 */
export function chooseScanAction(existing: ExistingScan | null, now: Date): "reuse" | "join" | "new" {
  if (!existing) return "new";
  if (existing.status === "completed") {
    return existing.expiresAt && existing.expiresAt > now ? "reuse" : "new";
  }
  if (existing.status === "queued" || existing.status === "running") {
    return now.getTime() - existing.createdAt.getTime() < SCAN_STALE_AFTER_MS ? "join" : "new";
  }
  return "new";
}
