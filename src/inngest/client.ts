import { Inngest } from "inngest";

/**
 * Scout's Inngest client. Keys come from INNGEST_EVENT_KEY and
 * INNGEST_SIGNING_KEY. In development it talks to the local Dev Server
 * (`pnpm dev:inngest`) unless INNGEST_DEV says otherwise.
 */
export const inngest = new Inngest({
  id: "scout",
  isDev: process.env.INNGEST_DEV ? undefined : process.env.NODE_ENV === "development",
  // Vercel functions run up to 300s (see the route's maxDuration); stop
  // starting new steps 20% before that so a run can checkpoint and continue.
  checkpointing: { maxRuntime: "240s" },
});
