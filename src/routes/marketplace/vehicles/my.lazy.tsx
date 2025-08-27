import MyVehiclesPage from '@pages/marketplace/my-vehicles-page';
import { createLazyFileRoute } from '@tanstack/react-router';

export const Route = createLazyFileRoute('/marketplace/vehicles/my')({
  component: MyVehiclesPage,
});
