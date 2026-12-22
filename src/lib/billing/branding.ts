import { planFeatures } from "@/config/plans";

/**
 * How a workspace's reports and proposals are branded right now. The free
 * trial carries a Scout watermark; white label needs a plan that includes it
 * and the workspace's own switch turned on. Read live, so upgrading brands
 * reports already shared and a refund brings the watermark back.
 */
export function brandingFor(planId: string | null | undefined, whiteLabelOn: boolean) {
  const features = planFeatures(planId);
  return { watermark: features.watermark, whiteLabel: features.whiteLabel && whiteLabelOn };
}
