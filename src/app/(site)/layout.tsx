import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { PinShower } from "@/components/marketing/pin-shower";
import { MotionProvider } from "@/components/motion/motion-provider";
import { SmoothScroll } from "@/components/motion/smooth-scroll";
import { SeasonBanner } from "@/components/seasonal/season-banner";

/** Public pages: the marketing site, blog, help center and legal pages. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <MotionProvider>
      <SeasonBanner />
      <SiteHeader />
      <main id="main" data-site className="flex flex-1 flex-col">
        {children}
      </main>
      <SiteFooter />
      <SmoothScroll />
      <PinShower />
      {/* Without JavaScript nothing animates, so sections that fade in are shown as is. */}
      <noscript>
        <style>{"[data-reveal]{opacity:1!important;transform:none!important}"}</style>
      </noscript>
    </MotionProvider>
  );
}
