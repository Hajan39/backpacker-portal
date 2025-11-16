import CreateTravelLogPage from '@/pages/travel-logs/create-travel-log-page';
import { createLazyFileRoute } from '@tanstack/react-router';

export const Route = createLazyFileRoute("/travel-logs/create")({
  component: CreateTravelLogPage,
});
