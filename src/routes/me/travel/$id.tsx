import EditTravelPlanPage from '@pages/me/edit-travel-plan-page';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/me/travel/$id')({
  component: EditTravelPlanPage,
});
