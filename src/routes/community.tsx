import { createFileRoute } from '@tanstack/react-router';
import { PageLayout } from '../components/common';

const CommunityPage: React.FC = () => {
  return (
    <PageLayout description="Connect with fellow backpackers" title="Community">
      <div className="py-12 text-center">
        <h2 className="mb-4 font-bold text-2xl text-gray-900">
          Backpacker Community
        </h2>
        <p className="text-gray-600">
          This section is coming soon! Here you'll be able to connect with other
          backpackers, share experiences, and find travel companions.
        </p>
      </div>
    </PageLayout>
  );
};

export const Route = createFileRoute('/community')({
  component: CommunityPage,
});
