import { createFileRoute, Outlet } from '@tanstack/react-router';

export const Route = createFileRoute('/travel/_layout')({
  component: TravelLayout,
});

function TravelLayout() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Outlet />
    </div>
  );
}
