import "server-only";
import { after } from "next/server";
import { SCAN_QUEUE_RESCUE_AFTER_MS } from "@/config/scan";
import { claimStaleQueuedScan } from "./progress";
import { runScanInline } from "./run";

/**
 * Runs a scan in the app if the job runner has not picked it up in time.
 * Only one caller can claim it. Returns true if this call started it.
 */
export async function rescueQueuedScan(scanId: string, workspaceId: string): Promise<boolean> {
  const claimed = await claimStaleQueuedScan(scanId, SCAN_QUEUE_RESCUE_AFTER_MS);
  if (claimed) after(() => runScanInline(scanId, { workspaceId, claimed: true }));
  return claimed;
}
