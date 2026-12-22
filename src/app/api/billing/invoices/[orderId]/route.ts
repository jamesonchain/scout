import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { routes } from "@/config/routes";
import { db } from "@/db";
import { orders } from "@/db/schema/orders";
import { getOrderForInvoice } from "@/server/billing/queries";
import { getPaymentProvider } from "@/server/payments";
import { requireWorkspace } from "@/server/workspaces/current";

/**
 * Sends a member to one of their workspace's invoices at the payment
 * provider. The link is fetched on demand and kept once found. Without an
 * invoice yet, the billing page explains why.
 */
export async function GET(request: Request, ctx: RouteContext<"/api/billing/invoices/[orderId]">) {
  const { orderId } = await ctx.params;
  const { workspace } = await requireWorkspace();
  const order = await getOrderForInvoice(workspace.id, orderId);
  const fallback = new URL(`${routes.settingsBilling}?invoice=unavailable`, request.url);
  if (!order) return NextResponse.redirect(fallback);
  if (order.invoiceUrl) return NextResponse.redirect(order.invoiceUrl);

  const url = await getPaymentProvider()?.getInvoiceUrl(order.providerOrderId);
  if (!url) return NextResponse.redirect(fallback);
  await db.update(orders).set({ invoiceUrl: url }).where(eq(orders.id, orderId));
  return NextResponse.redirect(url);
}
