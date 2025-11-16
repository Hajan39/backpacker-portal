import MarketplaceIndexPage from '@/pages/marketplace/marketplace-index-page';
import { createLazyFileRoute } from '@tanstack/react-router';

export const Route = createLazyFileRoute('/marketplace/')({
  component: MarketplaceIndexPage,
});
