import { createFileRoute, useParams } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import GuestRestrictionBanner from '@/components/common/guest-restriction-banner';
import { PageLayout } from '@/components/common/page-layout';
import { VehiclesPageSEO } from '@/components/seo/seo-wrapper';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Carousel,
  type CarouselApi,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/carousel';
import { useAuth } from '@/contexts/auth/auth-context';
import { VehiclesService } from '@/services/vehicles/vehicles-service';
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
  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(0);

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

  // Carousel API effect
  useEffect(() => {
    if (!api) {
      return;
    }

    setCurrent(api.selectedScrollSnap() + 1);

    api.on('select', () => {
      setCurrent(api.selectedScrollSnap() + 1);
    });
  }, [api]);

  const scrollTo = (index: number) => {
    api?.scrollTo(index);
  };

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
              <a href="/vehicles">
                {t('vehicles.error.backToList', 'Back to vehicles')}
              </a>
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
                <Badge variant="outline">
                  {t('vehicles.badges.public', 'Public')}
                </Badge>
              )}
            </div>
            <h1 className="mb-4 font-bold text-3xl text-gray-900">
              {vehicle.title}
            </h1>
            <div className="mb-4 grid gap-4 md:grid-cols-2">
              <div>
                <div className="mb-1 font-medium text-gray-700 text-sm">
                  {t('vehicles.details.make', 'Make')}
                </div>
                <div className="text-gray-900">{vehicle.make}</div>
              </div>
              <div>
                <div className="mb-1 font-medium text-gray-700 text-sm">
                  {t('vehicles.details.model', 'Model')}
                </div>
                <div className="text-gray-900">{vehicle.model}</div>
              </div>
              <div>
                <div className="mb-1 font-medium text-gray-700 text-sm">
                  {t('vehicles.details.year', 'Year')}
                </div>
                <div className="text-gray-900">{vehicle.year}</div>
              </div>
              <div>
                <div className="mb-1 font-medium text-gray-700 text-sm">
                  {t('vehicles.details.mileage', 'Mileage')}
                </div>
                <div className="text-gray-900">
                  {vehicle.mileageKm
                    ? `${vehicle.mileageKm.toLocaleString()} km`
                    : t(
                        'vehicles.details.mileageNotSpecified',
                        'Not specified'
                      )}
                </div>
              </div>
              <div>
                <div className="mb-1 font-medium text-gray-700 text-sm">
                  {t('vehicles.details.location', 'Location')}
                </div>
                <div className="text-gray-900">{vehicle.location}</div>
              </div>
              <div>
                <div className="mb-1 font-medium text-gray-700 text-sm">
                  {t('vehicles.details.condition', 'Condition')}
                </div>
                <div className="text-gray-900">{vehicle.condition}</div>
              </div>
            </div>
          </div>

          {/* Vehicle Photos */}
          {vehicle.photos && vehicle.photos.length > 0 && (
            <Card className="mb-8">
              <CardHeader>
                <CardTitle>{t('vehicles.photos.title', 'Photos')}</CardTitle>
              </CardHeader>
              <CardContent>
                {/* Main Carousel */}
                <div className="mb-6">
                  <Carousel className="w-full" setApi={setApi}>
                    <CarouselContent>
                      {vehicle.photos.map((photo, index) => (
                        <CarouselItem key={`photo-${vehicle.id}-${index}`}>
                          <div className="aspect-[16/9] w-full overflow-hidden rounded-lg">
                            <img
                              alt={`${vehicle.title} - ${t('vehicles.photos.photo', 'Photo')} ${index + 1}`}
                              className="h-full w-full object-cover"
                              height={400}
                              src={photo}
                              width={800}
                            />
                          </div>
                        </CarouselItem>
                      ))}
                    </CarouselContent>

                    {vehicle.photos.length > 1 && (
                      <>
                        <CarouselPrevious className="-translate-y-1/2 absolute top-1/2 left-4" />
                        <CarouselNext className="-translate-y-1/2 absolute top-1/2 right-4" />
                      </>
                    )}
                  </Carousel>
                </div>

                {/* Thumbnail Navigation */}
                {vehicle.photos.length > 1 && (
                  <div className="flex gap-3 overflow-x-auto">
                    {vehicle.photos.map((photo, index) => (
                      <button
                        className={`flex-shrink-0 overflow-hidden rounded-lg border-2 transition-all ${
                          current === index + 1
                            ? 'border-primary-500 ring-2 ring-primary-200'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                        key={`thumbnail-${vehicle.id}-${index}`}
                        onClick={() => scrollTo(index)}
                        type="button"
                      >
                        <img
                          alt={`${vehicle.title} thumbnail ${index + 1}`}
                          className="h-20 w-20 object-cover"
                          height={80}
                          src={photo}
                          width={80}
                        />
                      </button>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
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
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>
                {t('vehicles.contact.title', 'Contact Information')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <div className="mb-1 font-medium text-gray-700 text-sm">
                    {t('vehicles.contact.owner', 'Owner')}
                  </div>
                  <div className="text-gray-900">ID: {vehicle.ownerId}</div>
                </div>
                <div>
                  <div className="mb-1 font-medium text-gray-700 text-sm">
                    {t('vehicles.contact.email', 'Email')}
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
                {t('vehicles.actions.contact', 'Contact Owner')}
              </a>
            </Button>
            <Button asChild size="lg" variant="outline">
              <a href="/vehicles">
                {t('vehicles.vehicleActions.backToList', 'Back to vehicles')}
              </a>
            </Button>
          </div>
        </div>
      </PageLayout>
    </VehiclesPageSEO>
  );
};

export const Route = createFileRoute('/marketplace/vehicles/$vehicleId')({
  component: VehicleDetailPage,
});
