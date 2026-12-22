import { z } from "zod";
import { MAX_BULK_SCAN } from "@/config/scan";

/** Lead ids for a scan request: one from a lead page, up to 50 from a bulk selection. */
export const scanRequestSchema = z
  .array(z.string().regex(/^lead_[A-Za-z0-9]+$/, "Invalid lead"))
  .min(1, "Choose at least one lead to scan.")
  .max(MAX_BULK_SCAN, `You can scan up to ${MAX_BULK_SCAN} leads at a time.`);
