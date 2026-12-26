/**
 * One time: gives back the credit spent on leads that Scout now classifies
 * as branches of a chain or franchise (unlocking one is free since 25 Dec
 * 2026), and tells each affected workspace's owner in the bell how many
 * credits came back. Prints what it would refund unless run with --apply.
 * Safe to run again: each lead is refunded once, by its ledger key
 * (`chain:<lead>`), and never if it was already refunded as unreachable.
 * Usage: pnpm credits:refund-chains [--apply]   (DATABASE_URL=... for another database)
 */
import { applyChainRefunds, findChainRefunds } from "@/server/credits/chain-refund";

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

async function main() {
  const apply = process.argv.includes("--apply");
  const plan = await findChainRefunds();
  const credits = [...plan.values()].reduce((sum, leads) => sum + leads.length, 0);
  console.log(`Chain leads owed a credit: ${count(credits, "credit", "credits")} across ${count(plan.size, "workspace", "workspaces")}.`);
  for (const [workspaceId, leads] of plan) console.log(`  ${workspaceId}: ${leads.length}`);
  if (!apply) {
    console.log("Dry run: nothing changed. Run again with --apply to refund them.");
    return;
  }
  const refunded = await applyChainRefunds(plan);
  const total = [...refunded.values()].reduce((sum, n) => sum + n, 0);
  console.log(`Done: refunded ${count(total, "credit", "credits")} across ${count(refunded.size, "workspace", "workspaces")}, one notification each.`);
}

main().then(
  () => process.exit(0),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);
