import TravelPlanDetailPage from '@/pages/travel/travel-plan-detail-page';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/travel/$planId')({
  component: TravelPlanDetailPage,
});
