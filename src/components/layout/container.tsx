import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const sizes = {
  sm: "max-w-2xl",
  md: "max-w-4xl",
  lg: "max-w-6xl",
  xl: "max-w-7xl",
  /** Wide data screens like the leads table: up to 1400px. */
  wide: "max-w-[87.5rem]",
} as const;

/**
 * Centered content column with responsive horizontal padding. Inside the
 * app it marks a page root (data-page), which fades in on navigation and
 * when it replaces a loading skeleton.
 */
export function Container({
  size = "lg",
  className,
  ...props
}: ComponentProps<"div"> & { size?: keyof typeof sizes }) {
  return (
    <div data-page="" className={cn("mx-auto w-full px-5 md:px-6 lg:px-8 mobile-page", sizes[size], className)} {...props} />
  );
}
