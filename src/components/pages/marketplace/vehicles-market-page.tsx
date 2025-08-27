import { useAuth } from '@contexts/auth/auth-context';
import { VehiclesService } from '@services/vehicles/vehicles-service';
import { Link } from '@tanstack/react-router';
import { Filter as FilterIcon, Search } from 'lucide-react';
import type React from 'react';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type {
  Vehicle,
  VehicleCondition,
  VehicleListing,
} from '@/types/vehicles';
import { canCreate } from '@/utils/auth-utils';
import { VehiclesPageSEO } from '../../seo/seo-wrapper';
import VehicleCard from '../../vehicles/vehicle-card';
import VehiclesFilters from '../../vehicles/vehicles-filters';

type Filters = {
  make?: string;
  model?: string;
  year?: string;
  priceMin?: string;
  priceMax?: string;
  location?: string;
  condition?: VehicleCondition;
};

const VehiclesMarketPage: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const [listingsWithVehicles, setListingsWithVehicles] = useState<
    { listing: VehicleListing; vehicle: Vehicle }[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<Filters>({});
  const [sortBy, setSortBy] = useState('newest');
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Check if user can create vehicles
  const canCreateVehicles = canCreate(currentUser);

  // Check if user can interact with vehicles
  // const canInteractWithVehicles = canInteract(currentUser);

  const loadVehicles = useCallback(async () => {
    try {
      const data = await VehiclesService.getActiveListingsWithVehicles();
      setListingsWithVehicles(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVehicles();
  }, [loadVehicles]);

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value || undefined,
    }));
  };

  const handleSortChange = (newSortBy: string) => {
    setSortBy(newSortBy);
  };

  const handleClearFilters = () => {
    setFilters({});
    setSearchQuery('');
  };

  const filteredAndSortedListings = listingsWithVehicles
    .filter(({ listing, vehicle }) => {
      // Search query filter
      if (searchQuery) {
        const searchLower = searchQuery.toLowerCase();
        const matchesSearch =
          vehicle.title.toLowerCase().includes(searchLower) ||
          vehicle.make.toLowerCase().includes(searchLower) ||
          vehicle.model.toLowerCase().includes(searchLower) ||
          vehicle.location.toLowerCase().includes(searchLower) ||
          vehicle.description.toLowerCase().includes(searchLower);
        if (!matchesSearch) {
          return false;
        }
      }

      // Apply filters
      if (
        filters.make &&
        !vehicle.make.toLowerCase().includes(filters.make.toLowerCase())
      ) {
        return false;
      }
      if (
        filters.model &&
        !vehicle.model.toLowerCase().includes(filters.model.toLowerCase())
      ) {
        return false;
      }
      if (filters.year && vehicle.year.toString() !== filters.year) {
        return false;
      }
      if (
        filters.priceMin &&
        listing.price < Number.parseInt(filters.priceMin, 10)
      ) {
        return false;
      }
      if (
        filters.priceMax &&
        listing.price > Number.parseInt(filters.priceMax, 10)
      ) {
        return false;
      }
      if (
        filters.location &&
        !vehicle.location.toLowerCase().includes(filters.location.toLowerCase())
      ) {
        return false;
      }
      if (filters.condition && vehicle.condition !== filters.condition) {
        return false;
      }

      return true;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return (
            b.vehicle.createdAt.toMillis() - a.vehicle.createdAt.toMillis()
          );
        case 'oldest':
          return (
            a.vehicle.createdAt.toMillis() - b.vehicle.createdAt.toMillis()
          );
        case 'priceLow':
          return a.listing.price - b.listing.price;
        case 'priceHigh':
          return b.listing.price - a.listing.price;
        case 'mileageLow':
          return a.vehicle.mileageKm - b.vehicle.mileageKm;
        case 'mileageHigh':
          return b.vehicle.mileageKm - a.vehicle.mileageKm;
        default:
          return 0;
      }
    });

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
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
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="mb-8 text-center">
            <h1 className="mb-4 font-bold text-4xl text-gray-900">
              {t('vehicles.market.title', 'Vehicle Market')}
            </h1>
            <p className="mx-auto max-w-2xl text-gray-600 text-lg">
              {t(
                'vehicles.market.subtitle',
                'Discover the perfect vehicle for your travels'
              )}
            </p>
          </div>

          {/* Search and Actions Bar */}
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            {/* Search Bar */}
            <div className="relative max-w-md flex-1">
              <Search className="-translate-y-1/2 absolute top-1/2 left-3 h-5 w-5 text-gray-400" />
              <input
                className="w-full rounded-lg border border-gray-300 py-2 pr-4 pl-10 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t(
                  'vehicles.market.search.placeholder',
                  'Search vehicles...'
                )}
                type="text"
                value={searchQuery}
              />
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 font-medium text-gray-700 text-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
                onClick={() => setShowFilters(!showFilters)}
                type="button"
              >
                <FilterIcon className="h-4 w-4" />
                {t('vehicles.market.filters.title', 'Filters')}
              </button>
              {canCreateVehicles && (
                <Link
                  className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 font-medium text-sm text-white hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
                  to="/marketplace/vehicles/create"
                >
                  {t('vehicles.actions.create', 'Add vehicle')}
                </Link>
              )}
            </div>
          </div>

          {/* Filters */}
          {showFilters && (
            <div className="mb-6">
              <VehiclesFilters
                filters={filters}
                onClearFilters={handleClearFilters}
                onFilterChange={handleFilterChange}
                onSortChange={handleSortChange}
                sortBy={sortBy}
              />
            </div>
          )}

          {/* Debug Info */}
          <div className="mb-4 rounded-lg bg-blue-50 p-4 text-blue-800 text-sm">
            <p>
              <strong>Debug Info:</strong>
            </p>
            <p>Total listings with vehicles: {listingsWithVehicles.length}</p>
            <p>Filtered results: {filteredAndSortedListings.length}</p>
            <p>Loading: {loading ? 'Yes' : 'No'}</p>
          </div>

          {/* Results Count */}
          <div className="mb-6 flex items-center justify-between">
            <p className="text-gray-600 text-sm">
              {t('vehicles.market.results', 'Showing {{count}} vehicles', {
                count: filteredAndSortedListings.length,
              })}
            </p>
            {Object.values(filters).some(Boolean) && (
              <button
                className="text-primary-600 text-sm hover:text-primary-700"
                onClick={handleClearFilters}
                type="button"
              >
                {t('vehicles.market.filters.clearAll', 'Clear all filters')}
              </button>
            )}
          </div>

          {/* Vehicles Grid */}
          {filteredAndSortedListings.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredAndSortedListings.map(({ listing, vehicle }) => (
                <VehicleCard
                  key={listing.id}
                  listing={listing}
                  vehicle={vehicle}
                />
              ))}
            </div>
          ) : (
            <div className="py-16 text-center">
              <div className="mx-auto mb-4 h-16 w-16 text-gray-400">
                <svg
                  className="h-full w-full"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <title>No vehicles found</title>
                  <path
                    d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                  />
                </svg>
              </div>
              <h3 className="mb-2 font-medium text-gray-900 text-lg">
                {t('vehicles.market.noResults.title', 'No vehicles found')}
              </h3>
              <p className="text-gray-500">
                {t(
                  'vehicles.market.noResults.description',
                  'Try adjusting your filters or check back later'
                )}
              </p>
            </div>
          )}
        </div>
      </div>
    </VehiclesPageSEO>
  );
};

export default VehiclesMarketPage;
