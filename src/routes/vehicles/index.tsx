import { createFileRoute } from '@tanstack/react-router';
import VehiclesMarketPage from '../../components/pages/vehicles-market-page';

export const Route = createFileRoute('/vehicles/')({
  component: VehiclesMarketPage,
});
