import { createLazyFileRoute } from '@tanstack/react-router';
import { lazy, Suspense } from 'react';
import { generateId } from '@/utils/utils';

// Lazy load the privacy policy page component
const PrivacyPolicyPageComponent = lazy(
  () => import('../../components/pages/legal/privacy-policy-page')
);

// Loading skeleton for privacy policy page
const PrivacyPolicyPageSkeleton = () => (
  <div className="container mx-auto px-4 py-8">
    <div className="animate-pulse">
      <div className="mb-6 h-8 w-1/3 rounded bg-gray-200" />
      <div className="mb-4 h-4 w-2/3 rounded bg-gray-200" />
      <div className="mb-8 h-4 w-1/2 rounded bg-gray-200" />
      <div className="space-y-4">
        {Array.from({ length: 8 }).map(() => (
          <div
            className="h-20 rounded bg-gray-200"
            key={`privacy-skeleton-${generateId()}`}
          />
        ))}
      </div>
    </div>
  </div>
);

const PrivacyPolicyPageLazy: React.FC = () => {
  return (
    <Suspense fallback={<PrivacyPolicyPageSkeleton />}>
      <PrivacyPolicyPageComponent />
    </Suspense>
  );
};

export const Route = createLazyFileRoute('/legal/privacy-policy')({
  component: PrivacyPolicyPageLazy,
});
