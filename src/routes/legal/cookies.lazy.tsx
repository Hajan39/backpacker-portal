import { createLazyFileRoute } from '@tanstack/react-router';
import { lazy, Suspense } from 'react';
import { generateId } from '@/utils/utils';

// Lazy load the cookies page component
const CookiesPageComponent = lazy(
  () => import('../../components/pages/legal/cookies-page')
);

// Loading skeleton for cookies page
const CookiesPageSkeleton = () => (
  <div className="container mx-auto px-4 py-8">
    <div className="animate-pulse">
      <div className="mb-6 h-8 w-1/3 rounded bg-gray-200" />
      <div className="mb-4 h-4 w-2/3 rounded bg-gray-200" />
      <div className="mb-8 h-4 w-1/2 rounded bg-gray-200" />
      <div className="grid gap-6 md:grid-cols-3">
        {Array.from({ length: 3 }).map(() => (
          <div
            className="h-32 rounded bg-gray-200"
            key={`cookies-skeleton-${generateId()}`}
          />
        ))}
      </div>
    </div>
  </div>
);

const CookiesPageLazy: React.FC = () => {
  return (
    <Suspense fallback={<CookiesPageSkeleton />}>
      <CookiesPageComponent />
    </Suspense>
  );
};

export const Route = createLazyFileRoute('/legal/cookies')({
  component: CookiesPageLazy,
});
