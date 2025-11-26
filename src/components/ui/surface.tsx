import type React from "react";
import { cn } from "@/lib/utils";

/**
 * Surface component for consistent background and shadow styling
 * Replaces repeated "bg-white rounded-lg shadow" patterns
 */

interface SurfaceProps extends React.ComponentProps<"div"> {
  variant?: "default" | "elevated" | "outlined" | "ghost";
  hover?: boolean;
  padding?: "none" | "sm" | "md" | "lg" | "xl";
}

const surfaceVariants = {
  default: "bg-white rounded-lg shadow",
  elevated: "bg-white rounded-lg shadow-md",
  outlined: "bg-white rounded-lg border border-gray-200",
  ghost: "bg-white rounded-lg",
};

const surfacePadding = {
  none: "",
  sm: "p-3",
  md: "p-4",
  lg: "p-6",
  xl: "p-8",
};

function Surface({
  className,
  variant = "default",
  hover = false,
  padding = "none",
  ref,
  ...props
}: SurfaceProps & { ref?: React.Ref<HTMLDivElement> }): React.ReactElement {
  return (
    <div
      className={cn(
        surfaceVariants[variant],
        hover && "cursor-pointer transition-shadow hover:shadow-lg",
        surfacePadding[padding],
        className
      )}
      ref={ref}
      {...props}
    />
  );
}

Surface.displayName = "Surface";

export { Surface, surfaceVariants, surfacePadding };
export type { SurfaceProps };
