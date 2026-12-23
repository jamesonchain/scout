import { PageFade } from "@/components/motion/page-fade";

/** Remounts on every page change, which plays the fade between marketing pages. */
export default function SiteTemplate({ children }: { children: React.ReactNode }) {
  return <PageFade>{children}</PageFade>;
}
