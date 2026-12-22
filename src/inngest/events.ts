import { eventType } from "inngest";
import { z } from "zod";

/** A discovery search was created and should run. */
export const searchRequested = eventType("scout/search.requested", {
  schema: z.object({ searchId: z.string(), workspaceId: z.string() }),
});
