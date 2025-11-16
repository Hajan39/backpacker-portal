import TravelLogDetailPage from '@/pages/travel-logs/travel-log-detail-page';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute("/travel-logs/$logId")({
  component: TravelLogDetailPage,
});
