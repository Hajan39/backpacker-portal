import { createFileRoute, Outlet } from '@tanstack/react-router';

export const Route = createFileRoute('/marketplace/_layout')({
  component: MarketplaceLayout,
});

function MarketplaceLayout() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Outlet />
    </div>
  );
}
