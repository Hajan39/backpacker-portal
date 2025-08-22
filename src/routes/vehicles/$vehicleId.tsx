import { createFileRoute, useParams } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import GuestRestrictionBanner from '@/components/common/guest-restriction-banner';
import { PageLayout } from '@/components/common/page-layout';
import { VehiclesPageSEO } from '@/components/seo/seo-wrapper';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/auth/auth-context';
import { VehiclesService } from '@/services/vehicles/vehicles-service';
import type { Vehicle } from '@/types/vehicles';

// Mock function for now - should be imported from auth-utils
const canAccessVehicleDetails = (user: unknown) => user !== null;

const VehicleDetailPage: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const { vehicleId } = useParams({ from: '/vehicles/$vehicleId' });
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Check if user can access vehicle details
  const canAccess = canAccessVehicleDetails(currentUser);

  useEffect(() => {
    const load = async () => {
      if (!vehicleId) {
        return;
      }
      try {
        setLoading(true);
        const result = await VehiclesService.getVehicleById(vehicleId);
        setVehicle(result);
      } catch (e: unknown) {
        setError(
          e instanceof Error ? e.message : t('vehicles.error.loadFailed')
        );
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [vehicleId, t]);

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
              {t('vehicles.error.title')}
            </h2>
            <p className="mb-6 text-gray-600">
              {error || t('vehicles.error.notFound')}
            </p>
            <Button asChild>
              <a href="/vehicles">{t('vehicles.error.backToList')}</a>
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
        <div className="mx-auto max-w-4xl">
          {/* Vehicle Header */}
          <div className="mb-8 rounded-lg bg-white p-6 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <Badge variant="secondary">
                {vehicle.condition || 'Vehicle'}
              </Badge>
              {vehicle.visibility === 'PUBLIC' && (
                <Badge variant="outline">{t('vehicles.badges.public')}</Badge>
              )}
            </div>
            <h1 className="mb-4 font-bold text-3xl text-gray-900">
              {vehicle.title}
            </h1>
            <div className="mb-4 grid gap-4 md:grid-cols-2">
              <div>
                <div className="mb-1 font-medium text-gray-700 text-sm">
                  {t('vehicles.details.make')}
                </div>
                <div className="text-gray-900">{vehicle.make}</div>
              </div>
              <div>
                <div className="mb-1 font-medium text-gray-700 text-sm">
                  {t('vehicles.details.model')}
                </div>
                <div className="text-gray-900">{vehicle.model}</div>
              </div>
              <div>
                <div className="mb-1 font-medium text-gray-700 text-sm">
                  {t('vehicles.details.year')}
                </div>
                <div className="text-gray-900">{vehicle.year}</div>
              </div>
              <div>
                <div className="mb-1 font-medium text-gray-700 text-sm">
                  {t('vehicles.details.mileage')}
                </div>
                <div className="text-gray-900">
                  {vehicle.mileageKm
                    ? `${vehicle.mileageKm} km`
                    : t('vehicles.details.mileageNotSpecified')}
                </div>
              </div>
              <div>
                <div className="mb-1 font-medium text-gray-700 text-sm">
                  {t('vehicles.details.location')}
                </div>
                <div className="text-gray-900">{vehicle.location}</div>
              </div>
              <div>
                <div className="mb-1 font-medium text-gray-700 text-sm">
                  {t('vehicles.details.condition')}
                </div>
                <div className="text-gray-900">{vehicle.condition}</div>
              </div>
            </div>
          </div>

          {/* Vehicle Photos */}
          {vehicle.photos && vehicle.photos.length > 0 && (
            <Card className="mb-8">
              <CardHeader>
                <CardTitle>{t('vehicles.photos.title')}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-2">
                  {vehicle.photos.map((photo, index) => (
                    <div
                      className="overflow-hidden rounded-lg"
                      key={`photo-${vehicle.id}-${index}`}
                    >
                      <img
                        alt={`${vehicle.title} - ${t('vehicles.photos.photo')} ${index + 1}`}
                        className="h-64 w-full object-cover"
                        height={256}
                        src={photo}
                        width={400}
                      />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Vehicle Description */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>{t('vehicles.description.title')}</CardTitle>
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
                <CardTitle>{t('vehicles.equipment.title')}</CardTitle>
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
                <CardTitle>{t('vehicles.inspections.title')}</CardTitle>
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
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>{t('vehicles.contact.title')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <div className="mb-1 font-medium text-gray-700 text-sm">
                    {t('vehicles.contact.owner')}
                  </div>
                  <div className="text-gray-900">ID: {vehicle.ownerId}</div>
                </div>
                <div>
                  <div className="mb-1 font-medium text-gray-700 text-sm">
                    {t('vehicles.contact.email')}
                  </div>
                  <div className="text-gray-900">
                    <a
                      className="text-primary-600 hover:underline"
                      href={`mailto:${vehicle.contactEmail}`}
                    >
                      {vehicle.contactEmail}
                    </a>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-4">
            <Button asChild size="lg">
              <a
                href={`mailto:${vehicle.contactEmail}?subject=${encodeURIComponent(
                  t('vehicles.contact.emailSubject', { title: vehicle.title })
                )}`}
              >
                {t('vehicles.actions.contact')}
              </a>
            </Button>
            <Button asChild size="lg" variant="outline">
              <a href="/vehicles">{t('vehicles.vehicleActions.backToList')}</a>
            </Button>
          </div>
        </div>
      </PageLayout>
    </VehiclesPageSEO>
  );
};

export const Route = createFileRoute('/vehicles/$vehicleId')({
  component: VehicleDetailPage,
});
