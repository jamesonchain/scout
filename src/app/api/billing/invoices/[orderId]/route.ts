import { NextResponse } from "next/server";
import { routes } from "@/config/routes";
import { getOrderForInvoice } from "@/server/billing/queries";
import { getPaymentProvider } from "@/server/payments";
import { requireWorkspace } from "@/server/workspaces/current";

/**
 * Sends a member to one of their workspace's invoices at the payment
 * provider. Invoice links are signed and expire, so a fresh one is fetched
 * on every click. Without an invoice yet, the billing page explains why.
 */
export async function GET(request: Request, ctx: RouteContext<"/api/billing/invoices/[orderId]">) {
  const { orderId } = await ctx.params;
  const { workspace } = await requireWorkspace();
  const order = await getOrderForInvoice(workspace.id, orderId);
  const url = order ? await getPaymentProvider()?.getInvoiceUrl(order.providerOrderId) : null;
  return NextResponse.redirect(url ?? new URL(`${routes.settingsBilling}?invoice=unavailable`, request.url));
}
