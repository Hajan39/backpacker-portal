import { Link } from '@tanstack/react-router';
import type React from 'react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/auth/auth-context';
import { VehiclesService } from '../../services/vehicles/vehicles-service';
import type { Vehicle, VehicleListing } from '../../types/vehicles';
import { canCreate, canInteract } from '../../utils/auth-utils';
import { VehiclesPageSEO } from '../seo/seo-wrapper';

// Constants for magic numbers
const MAX_THUMBNAIL_PHOTOS = 5;

const VehiclesMarketPage: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const [listings, setListings] = useState<VehicleListing[]>([]);
  const [vehicleById, setVehicleById] = useState<
    Record<string, Vehicle | null>
  >({});
  const [loading, setLoading] = useState(true);

  // Check if user can create vehicles
  const canCreateVehicles = canCreate(currentUser);

  // Check if user can interact with vehicles
  const canInteractWithVehicles = canInteract(currentUser);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await VehiclesService.getActiveListings();
        setListings(data);
        // Load related vehicles for thumbnails
        const entries = await Promise.all(
          data.map(async (l) => {
            const v = await VehiclesService.getVehicleById(l.vehicleId);
            return [l.vehicleId, v] as const;
          })
        );
        const map: Record<string, Vehicle | null> = {};
        for (const [vid, v] of entries) {
          map[vid] = v;
        }
        setVehicleById(map);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-primary-600 border-b-2" />
            <span className="ml-3 text-gray-600">
              {t('common.loading', 'Loading...')}
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <VehiclesPageSEO>
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6 flex items-center justify-between">
            <h1 className="font-semibold text-2xl text-gray-900">
              {t('vehicles.market.title', 'Vehicle Market')}
            </h1>
            {canCreateVehicles && (
              <Link
                className="inline-flex items-center rounded-md bg-primary-500 px-4 py-2 text-white hover:bg-primary-600"
                to="/vehicles/create"
              >
                {t('vehicles.actions.create', 'Add vehicle')}
              </Link>
            )}
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {listings.map((listing) => {
              const vehicle = vehicleById[listing.vehicleId];
              const photos = vehicle?.photos ?? [];
              const mainPhoto = photos[0];
              return (
                <div
                  className="rounded-lg border border-gray-100 bg-white p-4 shadow-sm transition-all hover:border-primary-200 hover:shadow-md"
                  key={listing.id}
                >
                  {mainPhoto && (
                    <img
                      alt={vehicle?.title ?? 'Vehicle'}
                      className="mb-3 aspect-video w-full rounded-md object-cover"
                      height={200}
                      src={mainPhoto}
                      width={400}
                    />
                  )}
                  <div className="flex items-start justify-between">
                    <div className="font-medium text-gray-900 text-lg">
                      {listing.currency} {listing.price.toLocaleString()}
                    </div>
                    <span className="rounded-full bg-primary-100 px-2 py-0.5 font-medium text-primary-800 text-xs">
                      {listing.status}
                    </span>
                  </div>
                  <div className="mt-2 text-gray-600 text-sm">
                    {vehicle?.title ??
                      t('vehicles.market.listingId', 'Listing')}
                    : {listing.id}
                  </div>
                  {photos.length > 1 && (
                    <div className="mt-3 flex gap-2">
                      {photos.slice(1, MAX_THUMBNAIL_PHOTOS).map((p) => (
                        <img
                          alt="thumb"
                          className="h-12 w-16 rounded object-cover ring-1 ring-gray-200"
                          height={48}
                          key={p}
                          src={p}
                          width={64}
                        />
                      ))}
                    </div>
                  )}
                  {vehicle && (
                    <div className="mt-4">
                      {canInteractWithVehicles ? (
                        <Link
                          className="inline-flex w-full items-center justify-center rounded-md border border-primary-300 px-3 py-2 text-primary-700 hover:bg-primary-50"
                          params={{ vehicleId: vehicle.id }}
                          to="/vehicles/$vehicleId"
                        >
                          {t('vehicles.market.viewDetails', 'View Details')}
                        </Link>
                      ) : (
                        <div className="rounded border border-gray-200 p-2 text-center text-gray-500 text-sm">
                          {t(
                            'vehicles.loginRequired',
                            'Sign in to view details'
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </VehiclesPageSEO>
  );
};

export default VehiclesMarketPage;
