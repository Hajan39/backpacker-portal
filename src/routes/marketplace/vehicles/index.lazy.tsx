import VehiclesMarketPage from '@pages/vehicles-market-page';
import { createLazyFileRoute } from '@tanstack/react-router';

export const Route = createLazyFileRoute('/marketplace/vehicles/')({
  component: VehiclesMarketPage,
});
