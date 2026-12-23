import { Inngest } from "inngest";
import { INNGEST_CHECKPOINT_SECONDS } from "@/config/runtime";

/**
 * Scout's Inngest client. Keys come from INNGEST_EVENT_KEY and
 * INNGEST_SIGNING_KEY. In development it talks to the local Dev Server
 * (`pnpm dev:inngest`) unless INNGEST_DEV says otherwise.
 */
export const inngest = new Inngest({
  id: "scout",
  isDev: process.env.INNGEST_DEV ? undefined : process.env.NODE_ENV === "development",
  // Netlify stops a function at 60s. Quick steps share a request, but no new
  // step starts after this, so the slowest call (45s) still ends in time.
  checkpointing: { maxRuntime: `${INNGEST_CHECKPOINT_SECONDS}s` },
});
