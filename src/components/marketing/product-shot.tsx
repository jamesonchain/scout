import Image from "next/image";
import type { GuideScreen } from "@/content/guide";
import { cn } from "@/lib/utils";

/** Every screen `pnpm product:screenshots` captures: the marketing screens and one per guide section. */
export type ProductScreen = GuideScreen;

/** Screenshots are 1440 by 900 app viewports, saved at 1600 wide. */
const WIDTH = 1600;
const HEIGHT = 1000;

type Props = {
  screen: ProductScreen;
  alt: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
};

/**
 * A real screenshot of the app, taken by `pnpm product:screenshots`, in the
 * visitor's theme. The other theme's image is display:none, so the browser
 * never downloads it.
 */
export function ProductShot({ screen, alt, className, priority, sizes = "(min-width: 1024px) 720px, 100vw" }: Props) {
  const shared = { width: WIDTH, height: HEIGHT, sizes, priority, className: "h-auto w-full" };
  return (
    <div className={cn("overflow-hidden rounded-[10px] border bg-card shadow-sm", className)}>
      <Image src={`/product/${screen}-light.webp`} alt={alt} {...shared} className={cn(shared.className, "dark:hidden")} />
      <Image src={`/product/${screen}-dark.webp`} alt={alt} {...shared} className={cn(shared.className, "hidden dark:block")} />
    </div>
  );
}
