import { lazy, Suspense } from 'react';

// Lazy load virtual components
const VirtualListComponent = lazy(() => import('./virtual-list'));
const VirtualGridComponent = lazy(() => import('./virtual-grid'));

// Loading skeletons
const VirtualListSkeleton = () => (
  <div className="animate-pulse space-y-2">
    {Array.from({ length: 10 }).map((_, i) => (
      <div className="h-16 rounded bg-gray-200" key={i} />
    ))}
  </div>
);

const VirtualGridSkeleton = () => (
  <div className="grid animate-pulse grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
    {Array.from({ length: 12 }).map((_, i) => (
      <div className="h-48 rounded bg-gray-200" key={i} />
    ))}
  </div>
);

// Lazy wrapper components
export const VirtualListLazy = (props: any) => {
  return (
    <Suspense fallback={<VirtualListSkeleton />}>
      <VirtualListComponent {...props} />
    </Suspense>
  );
};

export const VirtualGridLazy = (props: any) => {
  return (
    <Suspense fallback={<VirtualGridSkeleton />}>
      <VirtualGridComponent {...props} />
    </Suspense>
  );
};
