import { z } from "zod";
import { MAX_WIDGETS, WIDGET_IDS, WIDGET_SIZES } from "@/config/widgets";

export const dashboardLayoutSchema = z
  .array(z.object({ id: z.enum(WIDGET_IDS), size: z.enum(WIDGET_SIZES) }))
  .max(MAX_WIDGETS);
