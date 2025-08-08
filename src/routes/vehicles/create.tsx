import { createFileRoute } from '@tanstack/react-router';
import CreateVehiclePage from '../../components/pages/create-vehicle-page';

export const Route = createFileRoute('/vehicles/create')({
  component: CreateVehiclePage,
});
