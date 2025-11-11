import { createFileRoute } from '@tanstack/react-router';
import { MarketplaceLayout } from '@/components/layouts/section-layout';

export const Route = createFileRoute('/marketplace/_layout')({
  component: MarketplaceLayout,
});
