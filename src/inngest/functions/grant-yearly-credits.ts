import { grantYearlyMonthlyCredits } from "@/server/billing/yearly-grants";
import { inngest } from "../client";

/** Every hour: grants Pro yearly subscribers each month's leads as it comes due. */
export const grantYearlyCreditsFunction = inngest.createFunction(
  {
    id: "grant-yearly-credits",
    name: "Grant Pro yearly monthly credits",
    triggers: [{ cron: "TZ=UTC 20 * * * *" }],
    retries: 2,
    concurrency: [{ limit: 1 }],
  },
  async ({ step }) => step.run("grant-due-months", () => grantYearlyMonthlyCredits()),
);
