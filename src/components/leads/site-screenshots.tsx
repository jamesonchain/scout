import { ImageOff } from "lucide-react";
import Image from "next/image";

function Frame({ src, label, width, height }: { src: string | null; label: string; width: number; height: number }) {
  return (
    <figure className="flex flex-col gap-2">
      <div className="overflow-hidden rounded-lg border bg-muted/40">
        {src ? (
          <Image
            src={src}
            alt={`${label} screenshot of the website`}
            width={width}
            height={height}
            unoptimized
            className="h-auto w-full"
          />
        ) : (
          <div className="flex flex-col items-center justify-center gap-2 text-sm text-muted-foreground" style={{ aspectRatio: `${width} / ${height}` }}>
            <ImageOff className="size-5" aria-hidden="true" />
            No screenshot
          </div>
        )}
      </div>
      <figcaption className="text-xs text-muted-foreground">{label}</figcaption>
    </figure>
  );
}

/** Desktop and mobile screenshots of the first screen, side by side. */
export function SiteScreenshots({ desktop, mobile }: { desktop: string | null; mobile: string | null }) {
  return (
    <div className="grid grid-cols-[1fr_minmax(0,9rem)] items-start gap-4 sm:grid-cols-[1fr_minmax(0,11rem)]">
      <Frame src={desktop} label="Desktop" width={1440} height={900} />
      <Frame src={mobile} label="Mobile" width={390} height={844} />
    </div>
  );
}
