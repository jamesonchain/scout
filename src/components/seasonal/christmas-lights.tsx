import { cn } from "@/lib/utils";

/**
 * A thin string of Christmas lights hanging from the bottom edge of a
 * header, in season only. Pure CSS (see .season-lights in globals.css): no
 * JavaScript, no layout space, and still for people who ask for less motion.
 * The header must be positioned (sticky or relative).
 */
export function ChristmasLights({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("season-only season-lights pointer-events-none absolute inset-x-0 -bottom-[7px] z-10 h-[10px]", className)}
    />
  );
}
