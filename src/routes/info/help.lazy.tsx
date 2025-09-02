import { createLazyFileRoute } from '@tanstack/react-router';
import { lazy, Suspense } from 'react';
import { generateId } from '@/utils/utils';

// Lazy load the help page component
const HelpPageComponent = lazy(
  () => import('../../components/pages/info/help-page')
);

// Loading skeleton for help page
const HelpPageSkeleton = () => (
  <div className="container mx-auto px-4 py-8">
    <div className="animate-pulse">
      <div className="mb-6 h-8 w-1/3 rounded bg-gray-200" />
      <div className="mb-4 h-4 w-2/3 rounded bg-gray-200" />
      <div className="mb-8 h-4 w-1/2 rounded bg-gray-200" />
      <div className="space-y-4">
        {Array.from({ length: 6 }).map(() => (
          <div
            className="h-16 rounded bg-gray-200"
            key={`help-skeleton-${generateId()}`}
          />
        ))}
      </div>
    </div>
  </div>
);

const HelpPageLazy: React.FC = () => {
  return (
    <Suspense fallback={<HelpPageSkeleton />}>
      <HelpPageComponent />
    </Suspense>
  );
};

export const Route = createLazyFileRoute('/info/help')({
  component: HelpPageLazy,
});
