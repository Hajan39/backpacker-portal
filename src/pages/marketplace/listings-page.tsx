import { useAuth } from '@/contexts/auth/auth-context';
import { getActiveListings } from '@/services/listings/listings-service';
import type { ListingWithDetails, ListingFilters } from '@/types/listings';
import { LISTING_CATEGORIES, LISTING_CONDITION } from '@/types/listings';
import { useState, useEffect, useMemo } from 'react';
import { MainPageLayout } from '@/components/layouts/main-page-layout';
import { ListingCard } from '@/components/listings/listing-card';
import { useTranslation } from 'react-i18next';
import { Package } from 'lucide-react';
import { FilterInput } from '@/components/common/filter-input';
import { FilterSelect } from '@/components/common/filter-select';
import { EmptyState } from '@/components/common/empty-state';
import { ResultsGrid } from '@/components/common/results-grid';
import { MarketplacePageSEO } from '@/components/seo/seo-wrapper';
import type { ActiveFilter } from '@/components/common/active-filters';
import { useNavigate } from '@tanstack/react-router';

const ListingsPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [listings, setListings] = useState<ListingWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ListingFilters>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const loadListings = async (currentFilters: ListingFilters) => {
    setLoading(true);
    try {
      const data = await getActiveListings({ filters: currentFilters });
      setListings(data);
    } catch (err) {
      console.error('Error loading listings:', err);
      setError(err instanceof Error ? err.message : 'Failed to load listings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const filtersWithSearch = {
      ...filters,
      search: searchQuery.trim() || undefined,
    };
    loadListings(filtersWithSearch);
  }, [filters, searchQuery]);

  const clearFilters = () => {
    setFilters({});
    setSearchQuery('');
  };

  const hasActiveFilters = useMemo(() => {
    return searchQuery.trim() || Object.values(filters).some((value) => {
      if (value === undefined || value === null || value === '') return false;
      if (typeof value === 'number' && value === 0) return false;
      return true;
    });
  }, [filters, searchQuery]);

  // Create active filters array for display
  const activeFilters = useMemo<ActiveFilter[]>(() => {
    const result: ActiveFilter[] = [];

    if (searchQuery.trim()) {
      result.push({
        label: t('common.search', 'Search'),
        value: searchQuery,
        onRemove: () => setSearchQuery(''),
      });
    }

    if (filters.category) {
      const categoryLabel = Object.entries(LISTING_CATEGORIES).find(
        ([, value]) => value === filters.category
      )?.[1] || filters.category;
      result.push({
        label: t('listings.filters.category', 'Category'),
        value: categoryLabel.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
        onRemove: () =>
          setFilters((prev) => {
            const { category, ...rest } = prev;
            return rest;
          }),
      });
    }

    if (filters.condition) {
      const conditionLabel = Object.entries(LISTING_CONDITION).find(
        ([, value]) => value === filters.condition
      )?.[1] || filters.condition;
      result.push({
        label: t('listings.filters.condition', 'Condition'),
        value: conditionLabel.charAt(0).toUpperCase() + conditionLabel.slice(1),
        onRemove: () =>
          setFilters((prev) => {
            const { condition, ...rest } = prev;
            return rest;
          }),
      });
    }

    if (filters.location) {
      result.push({
        label: t('listings.filters.location', 'Location'),
        value: filters.location,
        onRemove: () =>
          setFilters((prev) => {
            const { location, ...rest } = prev;
            return rest;
          }),
      });
    }

    if (filters.min_price) {
      result.push({
        label: t('listings.filters.minPrice', 'Min Price'),
        value: `${filters.min_price.toLocaleString()} ${filters.currency || 'CZK'}`,
        onRemove: () =>
          setFilters((prev) => {
            const { min_price, ...rest } = prev;
            return rest;
          }),
      });
    }

    if (filters.max_price) {
      result.push({
        label: t('listings.filters.maxPrice', 'Max Price'),
        value: `${filters.max_price.toLocaleString()} ${filters.currency || 'CZK'}`,
        onRemove: () =>
          setFilters((prev) => {
            const { max_price, ...rest } = prev;
            return rest;
          }),
      });
    }

    if (filters.currency && !filters.min_price && !filters.max_price) {
      result.push({
        label: t('listings.filters.currency', 'Currency'),
        value: filters.currency,
        onRemove: () =>
          setFilters((prev) => {
            const { currency, ...rest } = prev;
            return rest;
          }),
      });
    }

    return result;
  }, [filters, searchQuery, t]);

  const createButton = currentUser ? {
    label: t('listings.createNew', 'Create Listing'),
    onClick: () => navigate({ to: '/me/listings/create' })
  } : undefined;

  const filtersContent = (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      <FilterSelect
        id="category-filter"
        label={t('listings.filters.category', 'Category')}
        onChange={(value) =>
          setFilters((prev) => ({
            ...prev,
            category: value || undefined,
          }))
        }
        options={Object.entries(LISTING_CATEGORIES).map(([key, value]) => ({
          value,
          label: value.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
        }))}
        value={filters.category || ''}
      />

      <FilterSelect
        id="condition-filter"
        label={t('listings.filters.condition', 'Condition')}
        onChange={(value) =>
          setFilters((prev) => ({
            ...prev,
            condition: value || undefined,
          }))
        }
        options={Object.entries(LISTING_CONDITION).map(([key, value]) => ({
          value,
          label: value.charAt(0).toUpperCase() + value.slice(1),
        }))}
        value={filters.condition || ''}
      />

      <FilterInput
        id="location-filter"
        label={t('listings.filters.location', 'Location')}
        onChange={(value) =>
          setFilters((prev) => ({
            ...prev,
            location: value || undefined,
          }))
        }
        placeholder="e.g. Prague"
        value={filters.location || ''}
      />

      <FilterInput
        id="min-price-filter"
        label={t('listings.filters.minPrice', 'Min Price')}
        onChange={(value) =>
          setFilters((prev) => ({
            ...prev,
            min_price: value ? Number(value) : undefined,
          }))
        }
        placeholder="0"
        type="number"
        value={filters.min_price?.toString() || ''}
      />

      <FilterInput
        id="max-price-filter"
        label={t('listings.filters.maxPrice', 'Max Price')}
        onChange={(value) =>
          setFilters((prev) => ({
            ...prev,
            max_price: value ? Number(value) : undefined,
          }))
        }
        placeholder="∞"
        type="number"
        value={filters.max_price?.toString() || ''}
      />

      <FilterSelect
        id="currency-filter"
        label={t('listings.filters.currency', 'Currency')}
        onChange={(value) =>
          setFilters((prev) => ({
            ...prev,
            currency: value || undefined,
          }))
        }
        options={[
          { value: 'CZK', label: 'CZK' },
          { value: 'EUR', label: 'EUR' },
          { value: 'USD', label: 'USD' },
        ]}
        value={filters.currency || ''}
      />
    </div>
  );

  return (
    <MarketplacePageSEO>
    <MainPageLayout
      title={t('listings.title', 'Marketplace')}
      description={t('listings.description', 'Browse vehicles, gear, and equipment for sale')}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder={t('listings.search.placeholder', 'Search listings...')}
      showFilters={showFilters}
      onToggleFilters={() => setShowFilters(!showFilters)}
      filtersContent={filtersContent}
      hasActiveFilters={Boolean(hasActiveFilters)}
      onClearFilters={clearFilters}
      activeFilters={activeFilters}
      createButton={createButton}
      resultsCount={listings.length}
      resultsLabel={t('listings.results', 'Showing {{count}} listings', { count: listings.length })}
      loading={loading}
      error={error}
      usePageLayout={true}
    >
      <ResultsGrid>
        {listings.length > 0 ? (
          listings.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              showActions={false}
            />
          ))
        ) : (
          <EmptyState
            description={t('listings.noResults.description', 'Try adjusting your filters or search term')}
            icon={Package}
            title={t('listings.noResults.title', 'No listings found')}
          />
          )}
        </ResultsGrid>
      </MainPageLayout>
    </MarketplacePageSEO>
  );
};

export default ListingsPage;

