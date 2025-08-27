import EditTravelPlanPage from '@components/pages/travel/edit-travel-plan-page';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/travel_/$planId/edit')({
  component: EditTravelPlanPage,
});
