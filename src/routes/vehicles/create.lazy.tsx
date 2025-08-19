import { createLazyFileRoute } from '@tanstack/react-router';
import CreateVehiclePage from '../../components/pages/create-vehicle-page';

export const Route = createLazyFileRoute('/vehicles/create')({
  component: CreateVehiclePage,
});
