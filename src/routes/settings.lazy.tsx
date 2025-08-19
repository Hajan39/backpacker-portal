import { createLazyFileRoute } from '@tanstack/react-router';
import { PageLayout } from '../components/common';

const SettingsPage: React.FC = () => {
  return (
    <PageLayout description="Manage your preferences" title="Settings">
      <div className="py-12 text-center">
        <h2 className="mb-4 font-bold text-2xl text-gray-900">Settings</h2>
        <p className="text-gray-600">
          Settings page is coming soon! Here you'll be able to manage your
          notifications, privacy settings, and account preferences.
        </p>
      </div>
    </PageLayout>
  );
};

export const Route = createLazyFileRoute('/settings')({
  component: SettingsPage,
});
