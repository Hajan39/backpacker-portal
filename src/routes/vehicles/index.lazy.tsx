import { createLazyFileRoute } from '@tanstack/react-router';
import VehiclesMarketPage from '../../components/pages/vehicles-market-page';

export const Route = createLazyFileRoute('/vehicles/')({
  component: VehiclesMarketPage,
});
