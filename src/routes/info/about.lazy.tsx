import { createLazyFileRoute } from '@tanstack/react-router';
import { lazy, Suspense } from 'react';
import { generateId } from '@/utils/utils';

// Lazy load the about page component
const AboutPageComponent = lazy(
  () => import('../../components/pages/info/about-page')
);

// Loading skeleton for about page
const AboutPageSkeleton = () => (
  <div className="container mx-auto px-4 py-8">
    <div className="animate-pulse">
      <div className="mb-6 h-8 w-1/3 rounded bg-gray-200" />
      <div className="mb-4 h-4 w-2/3 rounded bg-gray-200" />
      <div className="mb-8 h-4 w-1/2 rounded bg-gray-200" />
      <div className="grid gap-6 md:grid-cols-2">
        {Array.from({ length: 4 }).map(() => (
          <div
            className="h-32 rounded bg-gray-200"
            key={`about-skeleton-${generateId()}`}
          />
        ))}
      </div>
    </div>
  </div>
);

const AboutPageLazy: React.FC = () => {
  return (
    <Suspense fallback={<AboutPageSkeleton />}>
      <AboutPageComponent />
    </Suspense>
  );
};

export const Route = createLazyFileRoute('/info/about')({
  component: AboutPageLazy,
});
