import type { ComponentProps } from 'react';
import { lazy, Suspense } from 'react';

// Lazy load virtual components
const VirtualListComponent = lazy(() => import('./virtual-list'));
const VirtualGridComponent = lazy(() => import('./virtual-grid'));

// Constants for magic numbers
const SKELETON_ITEMS_COUNT = 10;
const GRID_SKELETON_ITEMS_COUNT = 12;

// Loading skeletons
const VirtualListSkeleton = () => (
  <div className="animate-pulse space-y-2">
    {Array.from({ length: SKELETON_ITEMS_COUNT }).map((_, i) => (
      <div
        className="h-16 rounded bg-gray-200"
        key={`skeleton-list-${i}-${Math.random()}`}
      />
    ))}
  </div>
);

const VirtualGridSkeleton = () => (
  <div className="grid animate-pulse grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
    {Array.from({ length: GRID_SKELETON_ITEMS_COUNT }).map((_, i) => (
      <div
        className="h-48 rounded bg-gray-200"
        key={`skeleton-grid-${i}-${Math.random()}`}
      />
    ))}
  </div>
);

// Lazy wrapper components
export const VirtualListLazy = (
  props: ComponentProps<typeof VirtualListComponent>
) => {
  return (
    <Suspense fallback={<VirtualListSkeleton />}>
      <VirtualListComponent {...props} />
    </Suspense>
  );
};

export const VirtualGridLazy = (
  props: ComponentProps<typeof VirtualGridComponent>
) => {
  return (
    <Suspense fallback={<VirtualGridSkeleton />}>
      <VirtualGridComponent {...props} />
    </Suspense>
  );
};
