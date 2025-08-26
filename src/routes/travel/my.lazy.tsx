import { createLazyFileRoute } from '@tanstack/react-router';
import MyTravelPlansPage from '@/components/pages/my-travel-plans-page';

export const Route = createLazyFileRoute('/travel/my')({
  component: MyTravelPlansPage,
});
