import Image from "next/image";
import type { BrandKit } from "@/db/schema";
import { CopyButton } from "./copy-button";

/** The prospect's logo, colors, fonts and social profiles, ready for a redesign pitch. */
export function BrandKitPanel({ kit }: { kit: Pick<BrandKit, "title" | "logoUrl" | "iconUrl" | "colors" | "fonts"> }) {
  const logo = kit.logoUrl ?? kit.iconUrl;
  return (
    <div className="flex flex-col gap-5">
      {logo ? (
        <div className="flex h-20 items-center justify-center rounded-lg border bg-[repeating-conic-gradient(var(--muted)_0%_25%,transparent_0%_50%)] bg-[length:16px_16px] p-4">
          <Image src={logo} alt={`${kit.title ?? "Business"} logo`} width={240} height={64} unoptimized className="max-h-12 w-auto object-contain" />
        </div>
      ) : null}
      {kit.colors.length > 0 ? (
        <div className="flex flex-col gap-2">
          <h3 className="text-xs font-medium text-muted-foreground">Colors</h3>
          <ul className="grid grid-cols-2 gap-2">
            {kit.colors.map((color) => (
              <li key={color.hex} className="flex items-center gap-2">
                <span className="size-6 shrink-0 rounded-md border" style={{ backgroundColor: color.hex }} aria-hidden="true" />
                <CopyButton value={color.hex} label={`color ${color.hex}`} className="num text-xs">
                  {color.hex}
                </CopyButton>
                {color.role && color.role !== "accent" ? (
                  <span className="truncate text-[11px] text-muted-foreground capitalize">{color.role}</span>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {kit.fonts.length > 0 ? (
        <div className="flex flex-col gap-2">
          <h3 className="text-xs font-medium text-muted-foreground">Fonts</h3>
          <ul className="flex flex-col gap-1 text-sm">
            {kit.fonts.map((font) => (
              <li key={font.name} className="flex items-baseline justify-between gap-2">
                <span className="truncate">{font.name}</span>
                {font.usage ? <span className="shrink-0 text-xs text-muted-foreground">{font.usage}</span> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
