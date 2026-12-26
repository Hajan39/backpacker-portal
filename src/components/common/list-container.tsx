import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

export type ListLayout = "grid" | "list";
export type EmptyStateStyle = "default" | "card";

export type ListContainerProps<T> = {
  items: T[];
  loading?: boolean;
  emptyMessage?: string;
  emptyStateStyle?: EmptyStateStyle;
  layout?: ListLayout;
  gridCols?: {
    default: string;
    md?: string;
    lg?: string;
    xl?: string;
  };
  gap?: string;
  className?: string;

  // Skeleton configuration
  skeletonCount?: number;
  renderSkeleton?: () => ReactNode;

  // Item rendering
  renderItem: (item: T, index: number) => ReactNode;

  // Optional additional content
  header?: ReactNode;
  footer?: ReactNode;
};

/**
 * Generic list container component that handles common list patterns:
 * - Loading states with skeletons
 * - Empty states with customizable styling
 * - Different layout types (grid, list)
 * - Flexible item rendering via render props
 */
export function ListContainer<T>({
  items,
  loading = false,
  emptyMessage,
  emptyStateStyle = "default",
  layout = "list",
  gridCols = {
    default: "grid-cols-1",
    md: "md:grid-cols-2",
    lg: "lg:grid-cols-3",
  },
  gap = "gap-4",
  className = "",
  skeletonCount = 6,
  renderSkeleton,
  renderItem,
  header,
  footer,
}: ListContainerProps<T>) {
  const { t } = useTranslation();
  const defaultEmptyMessage = emptyMessage || t("common.noItemsFound");

  // Loading state
  if (loading) {
    const defaultSkeleton = (
      <div className="h-32 animate-pulse rounded-lg bg-muted-strong" />
    );

    const skeletonItems = Array.from({ length: skeletonCount }, (_, i) => (
      <div key={`skeleton-${i.toString()}`}>
        {renderSkeleton ? renderSkeleton() : defaultSkeleton}
      </div>
    ));

    const containerClass =
      layout === "grid"
        ? `grid ${gridCols.default} ${gridCols.md} ${gridCols.lg} ${gridCols.xl} ${gap}`
        : "space-y-4";

    return (
      <div className={className}>
        {header}
        <div className={containerClass}>{skeletonItems}</div>
        {footer}
      </div>
    );
  }

  // Empty state
  if (items.length === 0) {
    const emptyStateClass =
      emptyStateStyle === "card"
        ? "rounded-xl border border-border border-dashed px-4 py-10 text-center"
        : "text-center py-12";

    return (
      <div className={className}>
        {header}
        <div className={emptyStateClass}>
          <p className="text-lg text-muted-foreground">{defaultEmptyMessage}</p>
        </div>
        {footer}
      </div>
    );
  }

  // Items list
  const containerClass =
    layout === "grid"
      ? `grid ${gridCols.default} ${gridCols.md} ${gridCols.lg} ${gridCols.xl} ${gap}`
      : "space-y-4";

  return (
    <div className={className}>
      {header}
      <div className={containerClass}>
        {items.map((item, index) => renderItem(item, index))}
      </div>
      {footer}
    </div>
  );
}
