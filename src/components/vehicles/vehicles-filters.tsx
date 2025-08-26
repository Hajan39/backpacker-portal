import { Filter, SortAsc, SortDesc, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { VehicleCondition } from '@/types/vehicles';

type VehiclesFiltersProps = {
  filters: {
    make?: string;
    model?: string;
    year?: string;
    priceMin?: string;
    priceMax?: string;
    location?: string;
    condition?: VehicleCondition;
  };
  sortBy: string;
  onFilterChange: (key: string, value: string) => void;
  onSortChange: (sortBy: string) => void;
  onClearFilters: () => void;
  className?: string;
};

const VehiclesFilters: React.FC<VehiclesFiltersProps> = ({
  filters,
  sortBy,
  onFilterChange,
  onSortChange,
  onClearFilters,
  className = '',
}) => {
  const { t } = useTranslation();

  const hasActiveFilters = Object.values(filters).some(Boolean);

  return (
    <div
      className={`rounded-lg border border-gray-200 bg-white p-4 shadow-sm ${className}`}
    >
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Filter className="h-5 w-5 text-gray-500" />
          <h3 className="font-medium text-gray-900">
            {t('vehicles.market.filters.title', 'Filters')}
          </h3>
        </div>
        {hasActiveFilters && (
          <button
            className="flex items-center gap-1 rounded-md px-2 py-1 text-gray-500 text-sm hover:bg-gray-100 hover:text-gray-700"
            onClick={onClearFilters}
            type="button"
          >
            <X className="h-4 w-4" />
            {t('vehicles.market.filters.clearAll', 'Clear all')}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {/* Make Filter */}
        <div>
          <label
            className="mb-2 block font-medium text-gray-700 text-sm"
            htmlFor="make-filter"
          >
            {t('vehicles.market.filters.make', 'Make')}
          </label>
          <input
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            id="make-filter"
            onChange={(e) => onFilterChange('make', e.target.value)}
            placeholder="e.g. Toyota"
            type="text"
            value={filters.make || ''}
          />
        </div>

        {/* Model Filter */}
        <div>
          <label
            className="mb-2 block font-medium text-gray-700 text-sm"
            htmlFor="model-filter"
          >
            {t('vehicles.market.filters.model', 'Model')}
          </label>
          <input
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            id="model-filter"
            onChange={(e) => onFilterChange('model', e.target.value)}
            placeholder="e.g. Camper"
            type="text"
            value={filters.model || ''}
          />
        </div>

        {/* Year Filter */}
        <div>
          <label
            className="mb-2 block font-medium text-gray-700 text-sm"
            htmlFor="year-filter"
          >
            {t('vehicles.market.filters.year', 'Year')}
          </label>
          <input
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            id="year-filter"
            onChange={(e) => onFilterChange('year', e.target.value)}
            placeholder="e.g. 2020"
            type="number"
            value={filters.year || ''}
          />
        </div>

        {/* Price Min Filter */}
        <div>
          <label
            className="mb-2 block font-medium text-gray-700 text-sm"
            htmlFor="price-min-filter"
          >
            {t('vehicles.market.filters.price', 'Price')} (min)
          </label>
          <input
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            id="price-min-filter"
            onChange={(e) => onFilterChange('priceMin', e.target.value)}
            placeholder="0"
            type="number"
            value={filters.priceMin || ''}
          />
        </div>

        {/* Price Max Filter */}
        <div>
          <label
            className="mb-2 block font-medium text-gray-700 text-sm"
            htmlFor="price-max-filter"
          >
            {t('vehicles.market.filters.price', 'Price')} (max)
          </label>
          <input
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            id="price-max-filter"
            onChange={(e) => onFilterChange('priceMax', e.target.value)}
            placeholder="100000"
            type="number"
            value={filters.priceMax || ''}
          />
        </div>

        {/* Location Filter */}
        <div>
          <label
            className="mb-2 block font-medium text-gray-700 text-sm"
            htmlFor="location-filter"
          >
            {t('vehicles.market.filters.location', 'Location')}
          </label>
          <input
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            id="location-filter"
            onChange={(e) => onFilterChange('location', e.target.value)}
            placeholder="e.g. Prague"
            type="text"
            value={filters.location || ''}
          />
        </div>

        {/* Condition Filter */}
        <div>
          <label
            className="mb-2 block font-medium text-gray-700 text-sm"
            htmlFor="condition-filter"
          >
            {t('vehicles.market.filters.condition', 'Condition')}
          </label>
          <select
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            id="condition-filter"
            onChange={(e) => onFilterChange('condition', e.target.value)}
            value={filters.condition || ''}
          >
            <option value="">
              {t('vehicles.market.filters.condition', 'Condition')}
            </option>
            <option value="EXCELLENT">
              {t('vehicles.condition.excellent', 'Excellent')}
            </option>
            <option value="GOOD">{t('vehicles.condition.good', 'Good')}</option>
            <option value="FAIR">{t('vehicles.condition.fair', 'Fair')}</option>
            <option value="NEEDS_ATTENTION">
              {t('vehicles.condition.needsAttention', 'Needs attention')}
            </option>
          </select>
        </div>
      </div>

      {/* Sort Options */}
      <div className="mt-6 border-gray-200 border-t pt-4">
        <div className="flex items-center justify-between">
          <h4 className="font-medium text-gray-900">
            {t('vehicles.market.sort.title', 'Sort by')}
          </h4>
          <div className="flex gap-2">
            <button
              className={`flex items-center gap-2 rounded-md px-3 py-2 font-medium text-sm transition-colors ${
                sortBy === 'newest'
                  ? 'bg-primary-100 text-primary-700'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
              onClick={() => onSortChange('newest')}
              type="button"
            >
              <SortDesc className="h-4 w-4" />
              {t('vehicles.market.sort.newest', 'Newest')}
            </button>
            <button
              className={`flex items-center gap-2 rounded-md px-3 py-2 font-medium text-sm transition-colors ${
                sortBy === 'oldest'
                  ? 'bg-primary-100 text-primary-700'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
              onClick={() => onSortChange('oldest')}
              type="button"
            >
              <SortAsc className="h-4 w-4" />
              {t('vehicles.market.sort.oldest', 'Oldest')}
            </button>
            <button
              className={`flex items-center gap-2 rounded-md px-3 py-2 font-medium text-sm transition-colors ${
                sortBy === 'priceLow'
                  ? 'bg-primary-100 text-primary-700'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
              onClick={() => onSortChange('priceLow')}
              type="button"
            >
              <SortAsc className="h-4 w-4" />
              {t('vehicles.market.sort.priceLow', 'Price: Low to High')}
            </button>
            <button
              className={`flex items-center gap-2 rounded-md px-3 py-2 font-medium text-sm transition-colors ${
                sortBy === 'priceHigh'
                  ? 'bg-primary-100 text-primary-700'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
              onClick={() => onSortChange('priceHigh')}
              type="button"
            >
              <SortDesc className="h-4 w-4" />
              {t('vehicles.market.sort.priceHigh', 'Price: High to Low')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VehiclesFilters;
