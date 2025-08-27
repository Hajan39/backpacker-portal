import { createLazyFileRoute } from '@tanstack/react-router';
import MyTravelPlansPage from '@/components/pages/travel/my-travel-plans-page';

export const Route = createLazyFileRoute('/travel/my')({
  component: MyTravelPlansPage,
});
