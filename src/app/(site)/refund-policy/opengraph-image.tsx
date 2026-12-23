import { REFUND_WINDOW_DAYS } from "@/config/billing";
import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from "@/lib/seo/og-image";

export const alt = "Scout refund policy";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return ogImage({
    eyebrow: "Refund policy",
    title: `Refunds within ${REFUND_WINDOW_DAYS} days of a purchase`,
    description: "How refunds work for one time plans, Pro subscriptions and top ups.",
  });
}
