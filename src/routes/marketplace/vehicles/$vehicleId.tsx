import { createFileRoute, Link, useParams } from '@tanstack/react-router';
import { lazy, Suspense, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import GuestRestrictionBanner from '@/components/common/guest-restriction-banner';
import { PageLayout } from '@/components/common/page-layout';
import { VehiclesPageSEO } from '@/components/seo/seo-wrapper';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

// Lazy loaded components
const VehicleDetailHeader = lazy(() =>
  import('@/components/vehicles/detail/VehicleDetailHeader').then((module) => ({
    default: module.VehicleDetailHeader,
  }))
);
const VehicleImageCarousel = lazy(() =>
  import('@/components/vehicles/detail/VehicleImageCarousel').then(
    (module) => ({ default: module.VehicleImageCarousel })
  )
);
const VehicleOwnerInfo = lazy(() =>
  import('@/components/vehicles/detail/VehicleOwnerInfo').then((module) => ({
    default: module.VehicleOwnerInfo,
  }))
);
const VehicleActionButtons = lazy(() =>
  import('@/components/vehicles/detail/VehicleActionButtons').then(
    (module) => ({ default: module.VehicleActionButtons })
  )
);

import { useAuth } from '@/contexts/auth/auth-context';
import { UserService } from '@/services/user/user-service';
import { VehiclesService } from '@/services/vehicles/vehicles-service';
import type { UserProfile } from '@/types/user';
import type { Vehicle } from '@/types/vehicles';

// Mock function for now - should be imported from auth-utils
const canAccessVehicleDetails = (user: unknown) => user !== null;

const VehicleDetailPage: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const { vehicleId } = useParams({ from: '/marketplace/vehicles/$vehicleId' });
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ownerProfile, setOwnerProfile] = useState<UserProfile | null>(null);

  // Check if user can access vehicle details
  const canAccess = canAccessVehicleDetails(currentUser);

  useEffect(() => {
    const load = async () => {
      if (!vehicleId) {
        setError('Vehicle ID is required');
        return;
      }

      try {
        setLoading(true);
        setError(null);
        const result = await VehiclesService.getVehicleById(vehicleId);
        setVehicle(result);
      } catch (e: unknown) {
        console.error('Error loading vehicle:', e);
        setError(
          e instanceof Error
            ? e.message
            : t('vehicles.error.loadFailed', 'Failed to load vehicle')
        );
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [vehicleId, t]);

  // Load owner profile for contact info
  useEffect(() => {
    const run = async () => {
      try {
        if (vehicle?.ownerId) {
          const p = await UserService.getProfile(vehicle.ownerId);
          setOwnerProfile(p ?? null);
        } else {
          setOwnerProfile(null);
        }
      } catch {
        setOwnerProfile(null);
      }
    };
    void run();
  }, [vehicle?.ownerId]);

  // Show restriction banner for unauthenticated users
  if (!canAccess) {
    return (
      <VehiclesPageSEO>
        <PageLayout
          description={t('vehicles.seo.description')}
          title={t('vehicles.seo.title')}
        >
          <GuestRestrictionBanner
            actionType="both"
            message={t('vehicles.restriction.message')}
            title={t('vehicles.restriction.title')}
          />
        </PageLayout>
      </VehiclesPageSEO>
    );
  }

  if (loading) {
    return (
      <VehiclesPageSEO>
        <PageLayout
          description={t('vehicles.seo.description')}
          title={t('vehicles.seo.title')}
        >
          <div className="flex items-center justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-primary-600 border-b-2" />
            <span className="ml-3 text-gray-600">
              {t('common.loading', 'Loading...')}
            </span>
          </div>
        </PageLayout>
      </VehiclesPageSEO>
    );
  }

  if (error || !vehicle) {
    return (
      <VehiclesPageSEO>
        <PageLayout
          description={t('vehicles.seo.description')}
          title={t('vehicles.seo.title')}
        >
          <div className="mx-auto max-w-2xl text-center">
            <div className="mb-6 text-red-500">
              <svg
                className="mx-auto h-16 w-16"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <title>Error icon</title>
                <path
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                />
              </svg>
            </div>
            <h2 className="mb-4 font-bold text-2xl text-gray-900">
              {t('vehicles.error.title', 'Error loading vehicle')}
            </h2>
            <p className="mb-6 text-gray-600">
              {error || t('vehicles.error.notFound', 'Vehicle not found')}
            </p>
            <p className="mb-6 text-gray-500 text-sm">
              Vehicle ID: {vehicleId}
            </p>
            <Button asChild>
              <Link to="/marketplace/vehicles">
                {t('vehicles.error.backToList', 'Back to vehicles')}
              </Link>
            </Button>
          </div>
        </PageLayout>
      </VehiclesPageSEO>
    );
  }

  return (
    <VehiclesPageSEO>
      <PageLayout
        description={vehicle.description || t('vehicles.seo.description')}
        title={vehicle.title}
      >
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          {/* Mobile Sticky Action Buttons */}
          <div className="fixed right-4 bottom-4 left-4 z-50 md:hidden">
            <div className="rounded-lg border bg-white p-4 shadow-lg">
              <Suspense
                fallback={
                  <div className="h-12 animate-pulse rounded-lg bg-gray-200" />
                }
              >
                <VehicleActionButtons
                  canAccess={canAccess}
                  currentUser={currentUser}
                  ownerProfile={ownerProfile}
                  vehicle={vehicle}
                />
              </Suspense>
            </div>
          </div>

          {/* Vehicle Header */}
          <Suspense
            fallback={
              <div className="mb-6 h-48 animate-pulse rounded-lg bg-gray-200 sm:mb-8" />
            }
          >
            <VehicleDetailHeader canAccess={canAccess} vehicle={vehicle} />
          </Suspense>

          {/* Vehicle Photos */}
          {vehicle.photos && vehicle.photos.length > 0 && (
            <Suspense
              fallback={
                <div className="mb-6 h-64 animate-pulse rounded-lg bg-gray-200 sm:mb-8" />
              }
            >
              <VehicleImageCarousel vehicle={vehicle} />
            </Suspense>
          )}

          {/* Vehicle Description */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>
                {t('vehicles.description.title', 'Description')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="prose max-w-none">
                <p className="whitespace-pre-wrap text-gray-700">
                  {vehicle.description}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Vehicle Equipment */}
          {vehicle.equipment && vehicle.equipment.length > 0 && (
            <Card className="mb-8">
              <CardHeader>
                <CardTitle>
                  {t('vehicles.equipment.title', 'Equipment')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {vehicle.equipment.map((item, index) => (
                    <Badge
                      key={`equipment-${vehicle.id}-${index}`}
                      variant="outline"
                    >
                      {item}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Vehicle Inspections */}
          {vehicle.inspectionsNotes && (
            <Card className="mb-8">
              <CardHeader>
                <CardTitle>
                  {t('vehicles.inspections.title', 'Inspections')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="prose max-w-none">
                  <p className="whitespace-pre-wrap text-gray-700">
                    {vehicle.inspectionsNotes}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Contact Information */}
          <Suspense
            fallback={
              <div className="mb-8 h-32 animate-pulse rounded-lg bg-gray-200" />
            }
          >
            <VehicleOwnerInfo ownerProfile={ownerProfile} />
          </Suspense>

          {/* Action Buttons - Desktop Only */}
          <div className="relative z-10 hidden md:flex">
            <Suspense
              fallback={
                <div className="h-12 w-64 animate-pulse rounded-lg bg-gray-200" />
              }
            >
              <VehicleActionButtons
                canAccess={canAccess}
                currentUser={currentUser}
                ownerProfile={ownerProfile}
                vehicle={vehicle}
              />
            </Suspense>
          </div>

          {/* Mobile Bottom Spacing */}
          <div className="h-20 md:hidden" />
        </div>
      </PageLayout>
    </VehiclesPageSEO>
  );
};

export const Route = createFileRoute('/marketplace/vehicles/$vehicleId')({
  component: VehicleDetailPage,
});
