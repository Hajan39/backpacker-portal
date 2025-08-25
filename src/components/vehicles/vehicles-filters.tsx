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
    <div className={`rounded-lg border border-gray-200 bg-white p-4 shadow-sm ${className}`}>
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Filter className="h-5 w-5 text-gray-500" />
          <h3 className="font-medium text-gray-900">
            {t('vehicles.market.filters.title', 'Filters')}
          </h3>
        </div>
        {hasActiveFilters && (
          <button
            className="flex items-center gap-1 rounded-md px-2 py-1 text-sm text-gray-500 hover:bg-gray-100 hover:text-gray-700"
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
          <label className="block mb-2 text-sm font-medium text-gray-700" htmlFor="make-filter">
            {t('vehicles.market.filters.make', 'Make')}
          </label>
          <input
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            id="make-filter"
            placeholder="e.g. Toyota"
            type="text"
            value={filters.make || ''}
            onChange={(e) => onFilterChange('make', e.target.value)}
          />
        </div>

        {/* Model Filter */}
        <div>
          <label className="block mb-2 text-sm font-medium text-gray-700" htmlFor="model-filter">
            {t('vehicles.market.filters.model', 'Model')}
          </label>
          <input
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            id="model-filter"
            placeholder="e.g. Camper"
            type="text"
            value={filters.model || ''}
            onChange={(e) => onFilterChange('model', e.target.value)}
          />
        </div>

        {/* Year Filter */}
        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">
            {t('vehicles.market.filters.year', 'Year')}
          </label>
          <input
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            placeholder="e.g. 2020"
            type="number"
            value={filters.year || ''}
            onChange={(e) => onFilterChange('year', e.target.value)}
          />
        </div>

        {/* Price Min Filter */}
        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">
            {t('vehicles.market.filters.price', 'Price')} (min)
          </label>
          <input
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            placeholder="0"
            type="number"
            value={filters.priceMin || ''}
            onChange={(e) => onFilterChange('priceMin', e.target.value)}
          />
        </div>

        {/* Price Max Filter */}
        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">
            {t('vehicles.market.filters.price', 'Price')} (max)
          </label>
          <input
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            placeholder="100000"
            type="number"
            value={filters.priceMax || ''}
            onChange={(e) => onFilterChange('priceMax', e.target.value)}
          />
        </div>

        {/* Location Filter */}
        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">
            {t('vehicles.market.filters.location', 'Location')}
          </label>
          <input
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            placeholder="e.g. Prague"
            type="text"
            value={filters.location || ''}
            onChange={(e) => onFilterChange('location', e.target.value)}
          />
        </div>

        {/* Condition Filter */}
        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">
            {t('vehicles.market.filters.condition', 'Condition')}
          </label>
          <select
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            value={filters.condition || ''}
            onChange={(e) => onFilterChange('condition', e.target.value)}
          >
            <option value="">{t('vehicles.market.filters.condition', 'Condition')}</option>
            <option value="EXCELLENT">{t('vehicles.condition.excellent', 'Excellent')}</option>
            <option value="GOOD">{t('vehicles.condition.good', 'Good')}</option>
            <option value="FAIR">{t('vehicles.condition.fair', 'Fair')}</option>
            <option value="NEEDS_ATTENTION">{t('vehicles.condition.needsAttention', 'Needs attention')}</option>
          </select>
        </div>
      </div>

      {/* Sort Options */}
      <div className="mt-6 border-t border-gray-200 pt-4">
        <div className="flex items-center justify-between">
          <h4 className="font-medium text-gray-900">
            {t('vehicles.market.sort.title', 'Sort by')}
          </h4>
          <div className="flex gap-2">
            <button
              className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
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
              className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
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
              className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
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
              className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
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
