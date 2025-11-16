import TravelPage from '@/pages/travel/travel-page';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/travel/')({
  component: TravelPage,
});
