import { sendDueReminders } from "@/server/pipeline/reminders";
import { inngest } from "../client";

/**
 * Every hour: emails deal owners whose next steps are due. Hourly rather than
 * daily so a date set to today still gets its reminder the same day; each
 * deal is reminded once.
 */
export const sendDealRemindersFunction = inngest.createFunction(
  {
    id: "send-deal-reminders",
    name: "Send deal reminders",
    triggers: [{ cron: "TZ=UTC 5 * * * *" }],
    retries: 2,
    concurrency: [{ limit: 1 }],
  },
  async ({ step }) => step.run("send-due-reminders", () => sendDueReminders()),
);
