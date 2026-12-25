import { NextResponse } from "next/server";
import { routes } from "@/config/routes";
import { getOrderForInvoice } from "@/server/billing/queries";
import { getPaymentProvider } from "@/server/payments";
import { requireWorkspace } from "@/server/workspaces/current";

/**
 * Sends a member to one of their workspace's invoices at the payment
 * provider. Invoice links are signed and expire, so a fresh one is fetched
 * on every click. A provider with no per order invoice link (Creem) opens
 * its customer portal, which lists every receipt. Without either, the
 * billing page explains why.
 */
export async function GET(request: Request, ctx: RouteContext<"/api/billing/invoices/[orderId]">) {
  const { orderId } = await ctx.params;
  const { workspace } = await requireWorkspace();
  const order = await getOrderForInvoice(workspace.id, orderId);
  const provider = getPaymentProvider();
  let url = order && provider ? await provider.getInvoiceUrl(order.providerOrderId) : null;
  if (!url && order && provider?.name === "creem" && workspace.billingCustomerId) {
    url = await provider
      .createPortalUrl({ workspaceId: workspace.id, returnUrl: new URL(routes.settingsBilling, request.url).toString(), customerId: workspace.billingCustomerId })
      .catch(() => null);
  }
  return NextResponse.redirect(url ?? new URL(`${routes.settingsBilling}?invoice=unavailable`, request.url));
}
