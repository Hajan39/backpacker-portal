import {
  createFileRoute,
  Link,
  useNavigate,
  useParams,
} from '@tanstack/react-router';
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
import { MessagesService } from '@/services/messages/messages-service';
import { UserService } from '@/services/user/user-service';
import { VehiclesService } from '@/services/vehicles/vehicles-service';
import type { CreateConversationData } from '@/types/messages';
import type { UserProfile } from '@/types/user';
import type { Vehicle } from '@/types/vehicles';

// Mock function for now - should be imported from auth-utils
const canAccessVehicleDetails = (user: unknown) => user !== null;

const VehicleDetailPage: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const { vehicleId } = useParams({ from: '/marketplace/vehicles/$vehicleId' });
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(0);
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
            <div className="flex gap-3 rounded-lg border bg-white p-4 shadow-lg">
              {currentUser && currentUser.uid !== vehicle?.ownerId && (
                <Button
                  className="h-12 flex-1 font-medium text-sm"
                  onClick={async () => {
                    console.log('Message Owner button clicked');
                    try {
                      console.log('Creating conversation data...');
                      const data: CreateConversationData = {
                        type: 'VEHICLE',
                        topicRef: { type: 'VEHICLE', id: vehicle.id },
                        participantIds: [vehicle.ownerId],
                      };
                      console.log('Data:', data);

                      const conv =
                        await MessagesService.getOrCreateConversation(
                          data,
                          currentUser
                        );
                      console.log('Conversation created:', conv);

                      console.log('Navigating to messages...');
                      await navigate({
                        to: '/user/messages',
                        search: { convId: conv.id },
                      });
                      console.log('Navigation completed');
                    } catch (error) {
                      console.error('Failed to create conversation:', error);
                    }
                  }}
                  size="lg"
                  type="button"
                  variant="outline"
                >
                  {t('vehicles.actions.messageOwner', 'Message Owner')}
                </Button>
              )}
              <Button
                asChild
                className="h-12 flex-1 font-medium text-sm"
                size="lg"
                variant="outline"
              >
                <Link to="/marketplace/vehicles">
                  {t('vehicles.vehicleActions.backToList', 'Back to vehicles')}
                </Link>
              </Button>
            </div>
          </div>

          {/* Vehicle Header */}
          <div className="mb-6 rounded-lg bg-white p-4 pb-24 shadow-sm sm:mb-8 sm:p-6 md:pb-6">
            <div className="mb-3 flex flex-wrap items-center gap-2 sm:mb-4">
              <Badge className="text-xs" variant="secondary">
                {vehicle.condition || 'Vehicle'}
              </Badge>
              {vehicle.visibility === 'PUBLIC' && (
                <Badge className="text-xs" variant="outline">
                  {t('vehicles.badges.public', 'Public')}
                </Badge>
              )}
            </div>
            <h1 className="mb-3 font-bold text-2xl text-gray-900 leading-tight sm:mb-4 sm:text-3xl">
              {vehicle.title}
            </h1>
            <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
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
            <Card className="mb-6 sm:mb-8">
              <CardHeader className="pb-3 sm:pb-6">
                <CardTitle className="text-lg sm:text-xl">
                  {t('vehicles.photos.title', 'Photos')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {/* Main Carousel */}
                <div className="mb-4 sm:mb-6">
                  <Carousel className="w-full" setApi={setApi}>
                    <CarouselContent>
                      {vehicle.photos.map((photo, index) => (
                        <CarouselItem key={`photo-${vehicle.id}-${index}`}>
                          <div className="aspect-[4/3] w-full overflow-hidden rounded-lg sm:aspect-[16/9]">
                            <img
                              alt={`${vehicle.title} - ${t('vehicles.photos.photo', 'Photo')} ${index + 1}`}
                              className="h-full w-full object-cover"
                              height={300}
                              src={photo}
                              width={400}
                            />
                          </div>
                        </CarouselItem>
                      ))}
                    </CarouselContent>

                    {vehicle.photos.length > 1 && (
                      <>
                        <CarouselPrevious className="-translate-y-1/2 absolute top-1/2 left-2 h-8 w-8 sm:left-4 sm:h-10 sm:w-10" />
                        <CarouselNext className="-translate-y-1/2 absolute top-1/2 right-2 h-8 w-8 sm:right-4 sm:h-10 sm:w-10" />
                      </>
                    )}
                  </Carousel>
                </div>

                {/* Thumbnail Navigation */}
                {vehicle.photos.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto pb-2 sm:gap-3">
                    {vehicle.photos.map((photo, index) => (
                      <button
                        className={`flex-shrink-0 touch-manipulation overflow-hidden rounded-lg border-2 transition-all ${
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
                          className="h-16 w-16 object-cover sm:h-20 sm:w-20"
                          height={64}
                          src={photo}
                          width={64}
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
                  <div className="text-gray-900">
                    {ownerProfile?.displayName ||
                      ownerProfile?.email ||
                      vehicle.ownerId}
                  </div>
                </div>
                <div>
                  <div className="mb-1 font-medium text-gray-700 text-sm">
                    {t('vehicles.contact.email', 'Email')}
                  </div>
                  <div className="break-all text-gray-900">
                    {vehicle.contactEmail}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons - Desktop Only */}
          <div className="relative z-10 hidden flex-wrap gap-4 md:flex">
            {currentUser && currentUser.uid !== vehicle?.ownerId && (
              <Button
                onClick={async () => {
                  console.log('Message Owner button clicked');
                  try {
                    console.log('Creating conversation data...');
                    const data: CreateConversationData = {
                      type: 'VEHICLE',
                      topicRef: { type: 'VEHICLE', id: vehicle.id },
                      participantIds: [vehicle.ownerId],
                    };
                    console.log('Data:', data);

                    const conv = await MessagesService.getOrCreateConversation(
                      data,
                      currentUser
                    );
                    console.log('Conversation created:', conv);

                    console.log('Navigating to messages...');
                    await navigate({
                      to: '/user/messages',
                      search: { convId: conv.id },
                    });
                    console.log('Navigation completed');
                  } catch (error) {
                    console.error('Failed to create conversation:', error);
                  }
                }}
                size="lg"
                type="button"
                variant="outline"
              >
                {t('vehicles.actions.messageOwner', 'Message Owner')}
              </Button>
            )}
            <Button asChild size="lg" variant="outline">
              <Link to="/marketplace/vehicles">
                {t('vehicles.vehicleActions.backToList', 'Back to vehicles')}
              </Link>
            </Button>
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
