import { createLazyFileRoute } from '@tanstack/react-router';
import { lazy, Suspense } from 'react';
import { generateId } from '@/utils/utils';

// Lazy load the terms of service page component
const TermsOfServicePageComponent = lazy(
  () => import('../../components/pages/legal/terms-of-service-page')
);

// Loading skeleton for terms of service page
const TermsOfServicePageSkeleton = () => (
  <div className="container mx-auto px-4 py-8">
    <div className="animate-pulse">
      <div className="mb-6 h-8 w-1/3 rounded bg-gray-200" />
      <div className="mb-4 h-4 w-2/3 rounded bg-gray-200" />
      <div className="mb-8 h-4 w-1/2 rounded bg-gray-200" />
      <div className="space-y-4">
        {Array.from({ length: 8 }).map(() => (
          <div
            className="h-20 rounded bg-gray-200"
            key={`terms-skeleton-${generateId()}`}
          />
        ))}
      </div>
    </div>
  </div>
);

const TermsOfServicePageLazy: React.FC = () => {
  return (
    <Suspense fallback={<TermsOfServicePageSkeleton />}>
      <TermsOfServicePageComponent />
    </Suspense>
  );
};

export const Route = createLazyFileRoute('/legal/terms-of-service')({
  component: TermsOfServicePageLazy,
});
