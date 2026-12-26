import type { ReactNode } from "react";

/**
 * Card skeleton for grid layouts (listings, travel logs)
 */
export function CardSkeleton({
  className = "",
}: {
  className?: string;
}): ReactNode {
  return (
    <div
      className={`animate-pulse overflow-hidden rounded-lg bg-card shadow ${className}`}
    >
      <div className="aspect-video bg-muted-strong" />
      <div className="space-y-3 p-4">
        <div className="h-6 w-3/4 rounded bg-muted-strong" />
        <div className="h-4 w-1/2 rounded bg-muted-strong" />
        <div className="h-16 rounded bg-muted-strong" />
        <div className="h-8 w-1/3 rounded bg-muted-strong" />
      </div>
    </div>
  );
}

/**
 * Simple list item skeleton for vertical lists (reviews, applications)
 */
export function ListItemSkeleton({
  height = "h-20",
  className = "",
}: {
  height?: string;
  className?: string;
}): ReactNode {
  return (
    <div
      className={`animate-pulse rounded-lg bg-muted ${height} ${className}`}
    />
  );
}
