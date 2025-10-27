import { useAuth } from '@contexts/auth/auth-context';
import VehicleListingForm from '@forms/vehicles/vehicle-listing-form';
import { VehiclesService } from '@services/vehicles/vehicles-service';
import { Link, useNavigate } from '@tanstack/react-router';
import Modal from '@ui/modal';
import type React from 'react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { InitiateTransferModal } from '@/components/vehicles/InitiateTransferModal';
import type { Vehicle, VehicleListing } from '@/types/vehicles';
import { MyVehiclesPageSEO } from '../../seo/seo-wrapper';

const MyVehiclesPage: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [listingByVehicleId, setListingByVehicleId] = useState<
    Record<string, VehicleListing | null>
  >({});
  const [showListModal, setShowListModal] = useState<{
    open: boolean;
    vehicleId?: string;
  }>({ open: false });
  const [price, setPrice] = useState<number>(0);
  const [currency, setCurrency] = useState<string>('EUR');
  const [loading, setLoading] = useState(true);

  // Function to refresh data after vehicle transfer
  const refreshDataAfterTransfer = async () => {
    if (!currentUser) {
      return;
    }

    try {
      // Obnovit vozidla
      const data = await VehiclesService.getMyVehicles(currentUser);
      setVehicles(data);

      // Obnovit listingy
      const entries = await Promise.all(
        data.map(async (vehicle) => {
          const listing = await VehiclesService.getListingForVehicle(
            vehicle.id,
            currentUser
          );
          return [vehicle.id, listing] as const;
        })
      );

      const map: Record<string, VehicleListing | null> = {};
      for (const [vid, l] of entries) {
        map[vid] = l;
      }
      setListingByVehicleId(map);
    } catch (error) {
      console.error(
        t('vehicles.myVehicles.refreshError', 'Error refreshing data:'),
        error
      );
    }
  };

  useEffect(() => {
    if (!currentUser) {
      navigate({ to: '/' });
      return;
    }

    const load = async () => {
      try {
        const data = await VehiclesService.getMyVehicles(currentUser);
        setVehicles(data);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [currentUser, navigate]);

  // Load listings for my vehicles
  useEffect(() => {
    const loadListings = async () => {
      if (!currentUser || vehicles.length === 0) {
        setListingByVehicleId({});
        return;
      }
      const entries = await Promise.all(
        vehicles.map(async (v) => {
          const l = await VehiclesService.getListingForVehicle(
            v.id,
            currentUser
          );
          return [v.id, l] as const;
        })
      );
      const map: Record<string, VehicleListing | null> = {};
      for (const [vid, l] of entries) {
        map[vid] = l;
      }
      setListingByVehicleId(map);
    };
    loadListings();
  }, [vehicles, currentUser]);

  if (loading) {
    return (
      <MyVehiclesPageSEO>
        <div className="min-h-screen bg-gray-50 py-8">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-primary-600 border-b-2" />
              <span className="ml-3 text-gray-600">
                {t('loading', 'Loading...')}
              </span>
            </div>
          </div>
        </div>
      </MyVehiclesPageSEO>
    );
  }

  return (
    <MyVehiclesPageSEO>
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6 flex items-center justify-between">
            <h1 className="font-semibold text-2xl">
              {t('myVehicles', 'My vehicles')}
            </h1>
            <Link
              className="inline-flex items-center rounded-md bg-primary-600 px-4 py-2 text-white hover:bg-primary-700"
              to="/marketplace/vehicles/create"
            >
              {t('add', 'Add vehicle')}
            </Link>
          </div>
          {vehicles.length === 0 ? (
            <div className="rounded-lg border bg-white p-8 text-center text-gray-600">
              {t('myVehicles.empty', "You don't have any vehicles yet.")}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {vehicles.map((v) => (
                <div
                  className="rounded-lg border bg-white p-4 shadow-sm"
                  key={v.id}
                >
                  {/* Horizontal layout - information on left, buttons on right */}
                  <div className="flex items-center justify-between">
                    {/* Left side - vehicle information */}
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium text-lg">
                        {v.title}
                      </div>
                      <div className="text-gray-600 text-sm">
                        {v.make} {v.model} • {v.year}
                      </div>
                      <div className="text-gray-600 text-sm">
                        {t('mileage', 'Mileage')}:{' '}
                        {v.mileageKm.toLocaleString()}
                      </div>
                      {listingByVehicleId[v.id] && (
                        <div className="mt-1 text-xs">
                          <span className="inline-flex items-center rounded bg-secondary-100 px-2 py-0.5 text-secondary-800">
                            {t('listing', 'Listing')}:{' '}
                            {listingByVehicleId[v.id]?.status}
                          </span>
                          {listingByVehicleId[v.id]?.price !== undefined && (
                            <span className="ml-2 text-gray-600">
                              {listingByVehicleId[v.id]?.currency}{' '}
                              {listingByVehicleId[
                                v.id
                              ]?.price?.toLocaleString?.()}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Right side - buttons */}
                    <div className="ml-4 flex flex-col gap-2">
                      <Link
                        className="inline-flex items-center rounded-md bg-gray-600 px-3 py-1.5 text-sm text-white hover:bg-gray-700"
                        params={{ vehicleId: v.id }}
                        to="/marketplace/vehicles/$vehicleId/edit"
                      >
                        {t('edit', 'Edit')}
                      </Link>
                      {/* Transfer button - only if vehicle is for sale */}
                      {listingByVehicleId[v.id]?.status === 'ACTIVE' &&
                        listingByVehicleId[v.id] && (
                          <InitiateTransferModal
                            listing={listingByVehicleId[v.id] as VehicleListing}
                            onTransferInitiated={refreshDataAfterTransfer}
                            vehicle={v}
                          >
                            <button
                              className="inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-orange-500 to-red-500 px-3 py-1.5 text-sm text-white shadow-md transition-all duration-200 hover:from-orange-600 hover:to-red-600 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 active:scale-95"
                              title={t('transfer', 'Převést vozidlo')}
                              type="button"
                            >
                              <svg
                                className="h-4 w-4"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                                xmlns="http://www.w3.org/2000/svg"
                              >
                                <title>Transfer icon</title>
                                <path
                                  d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                />
                              </svg>
                              {t('transfer', 'Převést vozidlo')}
                            </button>
                          </InitiateTransferModal>
                        )}
                      <button
                        aria-label={t(
                          'listModal.hint',
                          'Creates a listing with price and starts the selling process.'
                        )}
                        className="inline-flex items-center rounded-md bg-primary-600 px-3 py-1.5 text-sm text-white hover:bg-primary-700"
                        onClick={async () => {
                          if (!currentUser) {
                            return;
                          }
                          const existing =
                            listingByVehicleId[v.id] ??
                            (await VehiclesService.getListingForVehicle(
                              v.id,
                              currentUser
                            ));
                          if (existing && existing.status === 'ACTIVE') {
                            const updated = await VehiclesService.updateListing(
                              existing.id,
                              { status: 'CANCELLED' },
                              currentUser
                            );
                            setListingByVehicleId((prev) => ({
                              ...prev,
                              [v.id]: updated,
                            }));
                          } else if (
                            !existing ||
                            existing.status === 'CANCELLED'
                          ) {
                            setShowListModal({ open: true, vehicleId: v.id });
                            setPrice(0);
                            setCurrency('EUR');
                            return;
                          }
                          // Refresh listing in map
                          const latest =
                            await VehiclesService.getListingForVehicle(
                              v.id,
                              currentUser
                            );
                          setListingByVehicleId((prev) => ({
                            ...prev,
                            [v.id]: latest,
                          }));
                        }}
                        title={t(
                          'listModal.hint',
                          'Creates a listing with price and starts the selling process.'
                        )}
                        type="button"
                      >
                        {listingByVehicleId[v.id]?.status === 'ACTIVE'
                          ? t('takeOffSale', 'Remove from sale')
                          : t('listForSale', 'List for sale')}
                      </button>
                      {v.visibility === 'PRIVATE' ? (
                        <button
                          aria-label={t(
                            'publish',
                            'Makes vehicle public. This is not a listing for sale.'
                          )}
                          className="inline-flex items-center rounded-md bg-green-600 px-3 py-1.5 text-sm text-white hover:bg-green-700"
                          onClick={async () => {
                            if (!currentUser) {
                              return;
                            }
                            await VehiclesService.updateVehicle(
                              v.id,
                              { visibility: 'PUBLIC' },
                              currentUser
                            );
                            const data =
                              await VehiclesService.getMyVehicles(currentUser);
                            setVehicles(data);
                          }}
                          title={t(
                            'publish',
                            'Makes vehicle public. This is not a listing for sale.'
                          )}
                          type="button"
                        >
                          {t('publish', 'Publish')}
                        </button>
                      ) : (
                        <span className="inline-flex items-center rounded-md bg-gray-100 px-3 py-1.5 text-gray-700 text-sm">
                          {t('public', 'Public')}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          <Modal
            onClose={() => setShowListModal({ open: false })}
            open={showListModal.open}
            title={t('listModal.title', 'List for sale')}
          >
            <VehicleListingForm
              initialData={{ price, currency }}
              onCancel={() => setShowListModal({ open: false })}
              onSubmit={async (data) => {
                if (!(currentUser && showListModal.vehicleId)) {
                  return;
                }
                const created = await VehiclesService.createListing(
                  {
                    vehicleId: showListModal.vehicleId,
                    price: data.price,
                    currency: data.currency,
                  },
                  currentUser
                );
                setShowListModal({ open: false });
                setListingByVehicleId((prev) => ({
                  ...prev,
                  [showListModal.vehicleId as string]: created,
                }));
              }}
              submitLabel={t('listModal.confirm', 'List')}
            />
          </Modal>
        </div>
      </div>
    </MyVehiclesPageSEO>
  );
};

export default MyVehiclesPage;
