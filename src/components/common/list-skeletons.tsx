import type { ReactNode } from 'react';

/**
 * Card skeleton for grid layouts (listings, travel logs)
 */
export function CardSkeleton({ className = '' }: { className?: string }): ReactNode {
  return (
    <div className={`bg-white rounded-lg shadow overflow-hidden animate-pulse ${className}`}>
      <div className="aspect-video bg-gray-200" />
      <div className="p-4 space-y-3">
        <div className="h-6 bg-gray-200 rounded w-3/4" />
        <div className="h-4 bg-gray-200 rounded w-1/2" />
        <div className="h-16 bg-gray-200 rounded" />
        <div className="h-8 bg-gray-200 rounded w-1/3" />
      </div>
    </div>
  );
}

/**
 * Simple list item skeleton for vertical lists (reviews, applications)
 */
export function ListItemSkeleton({ height = 'h-32', className = '' }: {
  height?: string;
  className?: string;
}): ReactNode {
  return (
    <div className={`bg-gray-200 animate-pulse rounded-lg ${height} ${className}`} />
  );
}

/**
 * Compact card skeleton for smaller items
 */
export function CompactCardSkeleton({ className = '' }: { className?: string }): ReactNode {
  return (
    <div className={`bg-white rounded-lg shadow overflow-hidden animate-pulse ${className}`}>
      <div className="p-4 space-y-3">
        <div className="h-5 bg-gray-200 rounded w-2/3" />
        <div className="h-4 bg-gray-200 rounded w-1/2" />
        <div className="h-3 bg-gray-200 rounded w-3/4" />
        <div className="h-6 bg-gray-200 rounded w-1/4" />
      </div>
    </div>
  );
}
