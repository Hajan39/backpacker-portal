import CreateVehiclePage from '@pages/marketplace/create-vehicle-page';
import { createLazyFileRoute } from '@tanstack/react-router';

export const Route = createLazyFileRoute('/marketplace/vehicles/create')({
  component: CreateVehiclePage,
});
