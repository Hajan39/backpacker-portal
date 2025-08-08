import { Link } from '@tanstack/react-router';
import type React from 'react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { VehiclesService } from '../../services/vehicles/vehicles-service';
import type { VehicleListing } from '../../types/vehicles';

const VehiclesMarketPage: React.FC = () => {
  const { t } = useTranslation();
  const [listings, setListings] = useState<VehicleListing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await VehiclesService.getActiveListings();
        setListings(data);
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
            <div className="h-8 w-8 animate-spin rounded-full border-blue-600 border-b-2" />
            <span className="ml-3 text-gray-600">
              {t('common.loading', 'Načítání...')}
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="font-semibold text-2xl">
            {t('vehicles.market.title', 'Market s vozidly')}
          </h1>
          <Link
            className="inline-flex items-center rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
            to="/vehicles/create"
          >
            {t('vehicles.actions.create', 'Přidat vozidlo')}
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((listing) => (
            <div
              className="rounded-lg border bg-white p-4 shadow-sm"
              key={listing.id}
            >
              <div className="flex items-center justify-between">
                <div className="font-medium text-lg">
                  {listing.currency} {listing.price.toLocaleString()}
                </div>
                <span className="rounded bg-green-100 px-2 py-1 font-medium text-green-800 text-xs">
                  {listing.status}
                </span>
              </div>
              <div className="mt-2 text-gray-600 text-sm">
                {t('vehicles.market.listingId', 'Inzerát')}: {listing.id}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default VehiclesMarketPage;
