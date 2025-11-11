import { createFileRoute } from '@tanstack/react-router';
import { TravelLayout } from '@/components/layouts/section-layout';

export const Route = createFileRoute('/travel/_layout')({
  component: TravelLayout,
});
