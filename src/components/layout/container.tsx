import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const sizes = {
  sm: "max-w-2xl",
  md: "max-w-4xl",
  lg: "max-w-6xl",
  xl: "max-w-7xl",
} as const;

/** Centered content column with responsive horizontal padding. */
export function Container({
  size = "lg",
  className,
  ...props
}: ComponentProps<"div"> & { size?: keyof typeof sizes }) {
  return (
    <div className={cn("mx-auto w-full px-4 sm:px-6 lg:px-8", sizes[size], className)} {...props} />
  );
}
