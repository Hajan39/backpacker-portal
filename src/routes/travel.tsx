import { createFileRoute } from '@tanstack/react-router';
import { PageLayout } from '../components/common';

const TravelPage: React.FC = () => {
  return (
    <PageLayout description="Plan your backpacking adventures" title="Travel">
      <div className="py-12 text-center">
        <h2 className="mb-4 font-bold text-2xl text-gray-900">
          Travel Planning
        </h2>
        <p className="text-gray-600">
          This section is coming soon! Here you'll be able to plan your
          backpacking routes, find travel companions, and discover new
          destinations.
        </p>
      </div>
    </PageLayout>
  );
};

export const Route = createFileRoute('/travel')({
  component: TravelPage,
});
