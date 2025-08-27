import EditVehiclePage from '@components/pages/marketplace/edit-vehicle-page';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/marketplace/vehicles_/$vehicleId/edit')({
  component: EditVehiclePage,
});
