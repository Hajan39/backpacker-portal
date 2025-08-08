import { createFileRoute } from '@tanstack/react-router';
import EditVehiclePage from '../../components/pages/edit-vehicle-page';

export const Route = createFileRoute('/vehicles/$vehicleId/edit')({
  component: EditVehiclePage,
});
