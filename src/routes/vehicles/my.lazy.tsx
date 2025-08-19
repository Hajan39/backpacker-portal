import { createLazyFileRoute } from '@tanstack/react-router';
import MyVehiclesPage from '../../components/pages/my-vehicles-page';

export const Route = createLazyFileRoute('/vehicles/my')({
  component: MyVehiclesPage,
});
