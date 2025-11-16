import TravelLogsPage from '@/pages/travel-logs/travel-logs-page';
import { createLazyFileRoute } from '@tanstack/react-router';

export const Route = createLazyFileRoute("/travel-logs/")({
  component: TravelLogsPage,
});
