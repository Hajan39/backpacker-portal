import EditVehiclePage from '@pages/edit-vehicle-page';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/vehicles/$vehicleId/edit')({
  component: EditVehiclePage,
});
