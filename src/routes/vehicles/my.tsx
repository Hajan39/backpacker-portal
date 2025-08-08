import { createFileRoute } from '@tanstack/react-router';
import MyVehiclesPage from '../../components/pages/my-vehicles-page';

export const Route = createFileRoute('/vehicles/my')({
  component: MyVehiclesPage,
});
