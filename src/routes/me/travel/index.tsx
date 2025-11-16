import { createFileRoute } from '@tanstack/react-router';
import MyTravelPlansPage from '@/pages/me/my-travel-plans-page';

export const Route = createFileRoute('/me/travel/')({
  component: MyTravelPlansPage,
});
