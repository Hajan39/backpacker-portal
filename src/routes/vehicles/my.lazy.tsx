import MyVehiclesPage from '@pages/my-vehicles-page';
import { createLazyFileRoute } from '@tanstack/react-router';

export const Route = createLazyFileRoute('/vehicles/my')({
  component: MyVehiclesPage,
});
