import MyTravelLogsPage from '@/pages/user/my-travel-logs-page';
import { createLazyFileRoute } from '@tanstack/react-router';

export const Route = createLazyFileRoute("/user/travel-logs")({
  component: MyTravelLogsPage,
});
