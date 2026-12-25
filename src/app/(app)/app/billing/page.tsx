import { redirect } from "next/navigation";
import { routes } from "@/config/routes";

/**
 * Where a payment provider sends the buyer back (Creem's success URL). Opens
 * the billing page with the same query, such as checkout_id, so it can wait
 * for the verified payment webhook and then welcome the buyer. Nothing is
 * granted from this redirect.
 */
export default async function AppBillingPage({ searchParams }: PageProps<"/app/billing">) {
  const params = await searchParams;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string") query.set(key, value);
  }
  const search = query.toString();
  redirect(search ? `${routes.settingsBilling}?${search}` : routes.settingsBilling);
}
