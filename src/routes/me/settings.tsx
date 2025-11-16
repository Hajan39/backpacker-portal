import SettingsPage from '@/pages/me/settings-page';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/me/settings')({
  component: SettingsPage,
});
