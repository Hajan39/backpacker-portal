import VehiclesMarketPage from '@pages/marketplace/vehicles-market-page';
import { createLazyFileRoute } from '@tanstack/react-router';

export const Route = createLazyFileRoute('/marketplace/vehicles/')({
  component: VehiclesMarketPage,
});
