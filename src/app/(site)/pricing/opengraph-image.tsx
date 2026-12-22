import { getPlan } from "@/config/plans";
import { formatMoney } from "@/lib/format";
import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from "@/lib/seo/og-image";

export const alt = "Scout pricing";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  const starter = getPlan("starter");
  const pro = getPlan("pro_monthly");
  return ogImage({
    eyebrow: "Pricing",
    title: "Pay for the leads you scan. Nothing else.",
    description: `Start free. Starter ${formatMoney(starter.priceCents)} once, Pro ${formatMoney(pro.priceCents)} a month. Credits never expire.`,
  });
}
