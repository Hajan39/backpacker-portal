import { Link, useNavigate } from '@tanstack/react-router';
import type React from 'react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/auth/auth-context';
import { VehiclesService } from '../../services/vehicles/vehicles-service';
import type { Vehicle, VehicleListing } from '../../types/vehicles';
import { FormInput } from '../forms/form-input';
import { MyVehiclesPageSEO } from '../seo/seo-wrapper';
import { Button } from '../ui/button';
import Modal from '../ui/modal';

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
                {t('common.loading', 'Loading...')}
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
              {t('vehicles.my.title', 'My vehicles')}
            </h1>
            <Link
              className="inline-flex items-center rounded-md bg-primary-600 px-4 py-2 text-white hover:bg-primary-700"
              to="/vehicles/create"
            >
              {t('vehicles.actions.create', 'Add vehicle')}
            </Link>
          </div>
          {vehicles.length === 0 ? (
            <div className="rounded-lg border bg-white p-8 text-center text-gray-600">
              {t('vehicles.my.empty', "You don't have any vehicles yet.")}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {vehicles.map((v) => (
                <div
                  className="rounded-lg border bg-white p-4 shadow-sm"
                  key={v.id}
                >
                  <div className="mb-2 font-medium text-lg">{v.title}</div>
                  <div className="text-gray-600 text-sm">
                    {v.make} {v.model} • {v.year}
                  </div>
                  <div className="text-gray-600 text-sm">
                    {t('vehicles.my.mileage', 'Mileage')}:{' '}
                    {v.mileageKm.toLocaleString()}
                  </div>
                  {listingByVehicleId[v.id] && (
                    <div className="mt-2 text-xs">
                      <span className="inline-flex items-center rounded bg-secondary-100 px-2 py-0.5 text-secondary-800">
                        {t('vehicles.my.listing', 'Listing')}:{' '}
                        {listingByVehicleId[v.id]?.status}
                      </span>
                      {listingByVehicleId[v.id]?.price !== undefined && (
                        <span className="ml-2 text-gray-600">
                          {listingByVehicleId[v.id]?.currency}{' '}
                          {listingByVehicleId[v.id]?.price?.toLocaleString?.()}
                        </span>
                      )}
                    </div>
                  )}
                  <div className="mt-3 flex items-center gap-3">
                    <Link
                      className="inline-flex items-center rounded-md bg-gray-600 px-3 py-1.5 text-sm text-white hover:bg-gray-700"
                      params={{ vehicleId: v.id }}
                      to="/vehicles/$vehicleId/edit"
                    >
                      {t('common.edit', 'Edit')}
                    </Link>
                    <button
                      aria-label={t(
                        'vehicles.tooltips.listForSale',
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
                        'vehicles.tooltips.listForSale',
                        'Creates a listing with price and starts the selling process.'
                      )}
                      type="button"
                    >
                      {listingByVehicleId[v.id]?.status === 'ACTIVE'
                        ? t('vehicles.my.takeOffSale', 'Remove from sale')
                        : t('vehicles.my.listForSale', 'List for sale')}
                    </button>
                    {v.visibility === 'PRIVATE' ? (
                      <button
                        aria-label={t(
                          'vehicles.tooltips.publish',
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
                          'vehicles.tooltips.publish',
                          'Makes vehicle public. This is not a listing for sale.'
                        )}
                        type="button"
                      >
                        {t('vehicles.my.publish', 'Publish')}
                      </button>
                    ) : (
                      <span className="inline-flex items-center rounded-md bg-gray-100 px-3 py-1.5 text-gray-700 text-sm">
                        {t('vehicles.my.public', 'Public')}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
          <Modal
            footer={
              <>
                <Button
                  onClick={() => setShowListModal({ open: false })}
                  variant="secondary"
                >
                  {t('common.cancel', 'Cancel')}
                </Button>
                <Button
                  onClick={async () => {
                    if (!(currentUser && showListModal.vehicleId)) {
                      return;
                    }
                    const created = await VehiclesService.createListing(
                      { vehicleId: showListModal.vehicleId, price, currency },
                      currentUser
                    );
                    setShowListModal({ open: false });
                    setListingByVehicleId((prev) => ({
                      ...prev,
                      [showListModal.vehicleId as string]: created,
                    }));
                  }}
                >
                  {t('vehicles.listModal.confirm', 'List')}
                </Button>
              </>
            }
            onClose={() => setShowListModal({ open: false })}
            open={showListModal.open}
            title={t('vehicles.listModal.title', 'List for sale')}
          >
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <FormInput
                  id="listing-price"
                  label={t('vehicles.listModal.price', 'Price')}
                  min={0}
                  onChange={(e) => setPrice(Number(e.target.value))}
                  required
                  type="number"
                  value={price}
                />
                <FormInput
                  id="listing-currency"
                  label={t('vehicles.listModal.currency', 'Currency (ISO)')}
                  maxLength={3}
                  onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                  value={currency}
                />
              </div>
              <p className="text-gray-600 text-sm">
                {t(
                  'vehicles.listModal.hint',
                  'By entering a price you will create a listing for sale. Transfer requires confirmation from both parties.'
                )}
              </p>
            </div>
          </Modal>
        </div>
      </div>
    </MyVehiclesPageSEO>
  );
};

export default MyVehiclesPage;
