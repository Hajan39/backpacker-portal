import { createLazyFileRoute } from '@tanstack/react-router';
import { lazy, Suspense } from 'react';

// Lazy load the contact page component
const ContactPageComponent = lazy(
  () => import('../../components/pages/info/contact-page')
);

// Loading skeleton for contact page
const ContactPageSkeleton = () => (
  <div className="container mx-auto px-4 py-8">
    <div className="animate-pulse">
      <div className="mb-6 h-8 w-1/3 rounded bg-gray-200" />
      <div className="mb-4 h-4 w-2/3 rounded bg-gray-200" />
      <div className="mb-8 h-4 w-1/2 rounded bg-gray-200" />
      <div className="grid gap-6 md:grid-cols-2">
        <div className="h-64 rounded bg-gray-200" />
        <div className="h-64 rounded bg-gray-200" />
      </div>
    </div>
  </div>
);

const ContactPageLazy: React.FC = () => {
  return (
    <Suspense fallback={<ContactPageSkeleton />}>
      <ContactPageComponent />
    </Suspense>
  );
};

export const Route = createLazyFileRoute('/info/contact')({
  component: ContactPageLazy,
});
