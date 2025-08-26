import { useAuth } from '@contexts/auth/auth-context';
import { CreateTravelPlanForm } from '@forms/travel/create-travel-plan-form';
import { TravelService } from '@services/travel/travel-service';
import { createFileRoute, Outlet, useNavigate } from '@tanstack/react-router';
import {
  Calendar,
  Eye,
  EyeOff,
  Filter as FilterIcon,
  Globe,
  MapPin,
  Plus,
  Search,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PageLayout } from '@/components/common/page-layout';
import { TravelPageSEO } from '@/components/seo/seo-wrapper';
import type { TravelPlan } from '@/types/travel';

type TravelFilters = {
  search?: string;
  destinations?: string[];
  startDate?: string;
  endDate?: string;
  visibility?: 'PRIVATE' | 'PUBLIC';
};

const TravelPage: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [plans, setPlans] = useState<TravelPlan[]>([]);
  const [shared, setShared] = useState<TravelPlan[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<TravelFilters>({});
  const [showFilters, setShowFilters] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        if (currentUser) {
          const mine = await TravelService.getMyPlans(currentUser);
          setPlans(mine);
          const sharedWithMe = await TravelService.getSharedWithMe(currentUser);
          setShared(sharedWithMe);
        } else {
          const pub = await TravelService.getPublicPlans();
          setPlans(pub);
          setShared([]);
        }
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [currentUser]);

  // Filter plans based on search and filters
  const filteredPlans = plans.filter((plan) => {
    // Search filter
    if (searchQuery.trim()) {
      const searchLower = searchQuery.toLowerCase();
      const matchesSearch =
        plan.title.toLowerCase().includes(searchLower) ||
        plan.destinations.some((dest) =>
          dest.toLowerCase().includes(searchLower)
        ) ||
        plan.notes?.toLowerCase().includes(searchLower);
      if (!matchesSearch) {
        return false;
      }
    }

    // Destinations filter
    if (filters.destinations && filters.destinations.length > 0) {
      const hasMatchingDestination = filters.destinations.some((filterDest) =>
        plan.destinations.some((planDest) =>
          planDest.toLowerCase().includes(filterDest.toLowerCase())
        )
      );
      if (!hasMatchingDestination) {
        return false;
      }
    }

    // Start date filter
    if (
      filters.startDate &&
      plan.startDate &&
      plan.startDate < filters.startDate
    ) {
      return false;
    }

    // End date filter
    if (filters.endDate && plan.endDate && plan.endDate > filters.endDate) {
      return false;
    }

    // Visibility filter
    if (filters.visibility && plan.visibility !== filters.visibility) {
      return false;
    }

    return true;
  });

  const clearFilters = () => {
    setSearchQuery('');
    setFilters({});
  };

  const hasActiveFilters =
    searchQuery.trim() || Object.values(filters).some(Boolean);

  const handlePlanCreated = (created: TravelPlan) => {
    setPlans((p) => [created, ...p]);
    setShowCreateForm(false);
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) {
      return '—';
    }
    return new Date(dateString).toLocaleDateString();
  };

  const getDuration = (startDate?: string, endDate?: string) => {
    if (!(startDate && endDate)) {
      return '—';
    }
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return `${diffDays} days`;
  };

  return (
    <TravelPageSEO>
      <PageLayout description="Plan your backpacking adventures" title="Travel">
        <div className="min-h-screen bg-gray-50 py-8">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {/* Header */}
            <div className="mb-8 text-center">
              <h1 className="mb-4 font-bold text-4xl text-gray-900">
                {t('travel.title', 'Travel Planning')}
              </h1>
              <p className="mx-auto max-w-2xl text-gray-600 text-lg">
                {t(
                  'travel.description',
                  'Plan your backpacking adventures and connect with fellow travelers'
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
                    'travel.search.placeholder',
                    'Search travel plans...'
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
                  {t('travel.filters.title', 'Filters')}
                </button>
                {currentUser && (
                  <button
                    className="flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 font-medium text-sm text-white hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
                    onClick={() => setShowCreateForm(!showCreateForm)}
                    type="button"
                  >
                    <Plus className="h-4 w-4" />
                    {t('travel.createNew', 'Create Plan')}
                  </button>
                )}
              </div>
            </div>

            {/* Create Form */}
            {showCreateForm && currentUser && (
              <div className="mb-6 rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-medium text-gray-900 text-lg">
                    {t('travel.create.title', 'Create New Travel Plan')}
                  </h3>
                  <button
                    className="text-gray-400 hover:text-gray-600"
                    onClick={() => setShowCreateForm(false)}
                    type="button"
                  >
                    ×
                  </button>
                </div>
                <CreateTravelPlanForm
                  currentUser={currentUser}
                  onPlanCreated={handlePlanCreated}
                />
              </div>
            )}

            {/* Filters */}
            {showFilters && (
              <div className="mb-6 rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-medium text-gray-900">
                    {t('travel.filters.title', 'Filters')}
                  </h3>
                  {hasActiveFilters && (
                    <button
                      className="text-primary-600 text-sm hover:text-primary-700"
                      onClick={clearFilters}
                      type="button"
                    >
                      {t('travel.filters.clearAll', 'Clear all')}
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                  {/* Destinations Filter */}
                  <div>
                    <label
                      className="mb-2 block font-medium text-gray-700 text-sm"
                      htmlFor="destinations-filter"
                    >
                      {t('travel.filters.destinations', 'Destinations')}
                    </label>
                    <input
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                      id="destinations-filter"
                      onChange={(e) =>
                        setFilters((prev) => ({
                          ...prev,
                          destinations: e.target.value
                            .split(',')
                            .map((d) => d.trim())
                            .filter(Boolean),
                        }))
                      }
                      placeholder="e.g. Prague, Vienna"
                      type="text"
                      value={filters.destinations?.join(', ') || ''}
                    />
                  </div>

                  {/* Start Date Filter */}
                  <div>
                    <label
                      className="mb-2 block font-medium text-gray-700 text-sm"
                      htmlFor="start-date-filter"
                    >
                      {t('travel.filters.startDate', 'Start Date')}
                    </label>
                    <input
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                      id="start-date-filter"
                      onChange={(e) =>
                        setFilters((prev) => ({
                          ...prev,
                          startDate: e.target.value,
                        }))
                      }
                      type="date"
                      value={filters.startDate || ''}
                    />
                  </div>

                  {/* End Date Filter */}
                  <div>
                    <label
                      className="mb-2 block font-medium text-gray-700 text-sm"
                      htmlFor="end-date-filter"
                    >
                      {t('travel.filters.endDate', 'End Date')}
                    </label>
                    <input
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                      id="end-date-filter"
                      onChange={(e) =>
                        setFilters((prev) => ({
                          ...prev,
                          endDate: e.target.value,
                        }))
                      }
                      type="date"
                      value={filters.endDate || ''}
                    />
                  </div>

                  {/* Visibility Filter */}
                  <div>
                    <label
                      className="mb-2 block font-medium text-gray-700 text-sm"
                      htmlFor="visibility-filter"
                    >
                      {t('travel.filters.visibility', 'Visibility')}
                    </label>
                    <select
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                      id="visibility-filter"
                      onChange={(e) =>
                        setFilters((prev) => ({
                          ...prev,
                          visibility: e.target.value as
                            | 'PRIVATE'
                            | 'PUBLIC'
                            | undefined,
                        }))
                      }
                      value={filters.visibility || ''}
                    >
                      <option value="">{t('travel.filters.all', 'All')}</option>
                      <option value="PUBLIC">
                        {t('travel.visibility.public', 'Public')}
                      </option>
                      <option value="PRIVATE">
                        {t('travel.visibility.private', 'Private')}
                      </option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Results Count */}
            <div className="mb-6 flex items-center justify-between">
              <p className="text-gray-600 text-sm">
                {t('travel.results', 'Showing {{count}} travel plans', {
                  count: filteredPlans.length,
                })}
              </p>
            </div>

            {/* Loading State */}
            {loading && (
              <div className="flex items-center justify-center py-12">
                <div className="h-8 w-8 animate-spin rounded-full border-primary-600 border-b-2" />
                <span className="ml-3 text-gray-600">
                  {t('common.loading', 'Loading...')}
                </span>
              </div>
            )}

            {/* Travel Plans Grid */}
            {!loading && (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filteredPlans.length > 0 ? (
                  filteredPlans.map((plan) => (
                    <button
                      className="group cursor-pointer rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition-all hover:border-primary-200 hover:shadow-md"
                      key={plan.id}
                      onClick={() =>
                        navigate({
                          to: '/travel/$planId',
                          params: { planId: plan.id },
                        })
                      }
                      type="button"
                    >
                      {/* Header */}
                      <div className="mb-3 flex items-start justify-between">
                        <h3 className="line-clamp-2 font-semibold text-gray-900">
                          {plan.title}
                        </h3>
                        <div className="flex items-center gap-1 text-gray-400">
                          {plan.visibility === 'PUBLIC' ? (
                            <Eye className="h-4 w-4" />
                          ) : (
                            <EyeOff className="h-4 w-4" />
                          )}
                        </div>
                      </div>

                      {/* Destinations */}
                      {plan.destinations.length > 0 && (
                        <div className="mb-3 flex items-center gap-2 text-gray-600 text-sm">
                          <MapPin className="h-4 w-4 text-gray-400" />
                          <span className="line-clamp-1">
                            {plan.destinations.join(' • ')}
                          </span>
                        </div>
                      )}

                      {/* Dates and Duration */}
                      <div className="mb-3 space-y-1 text-gray-600 text-sm">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-gray-400" />
                          <span>
                            {formatDate(plan.startDate)} -{' '}
                            {formatDate(plan.endDate)}
                          </span>
                        </div>
                        <div className="ml-6 text-gray-500 text-xs">
                          {t('travel.duration', 'Duration')}:{' '}
                          {getDuration(plan.startDate, plan.endDate)}
                        </div>
                      </div>

                      {/* Notes Preview */}
                      {plan.notes && (
                        <p className="mb-3 line-clamp-2 text-gray-600 text-sm">
                          {plan.notes}
                        </p>
                      )}

                      {/* Footer */}
                      <div className="mt-auto flex items-center justify-between text-gray-500 text-xs">
                        <div className="flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          <span>
                            {plan.participantIds
                              ? plan.participantIds.length + 1
                              : 1}{' '}
                            {t('travel.participants', 'participants')}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Globe className="h-3 w-3" />
                          <span>
                            {plan.visibility === 'PUBLIC'
                              ? t('travel.public', 'Public')
                              : t('travel.private', 'Private')}
                          </span>
                        </div>
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="col-span-full py-12 text-center">
                    <div className="mx-auto mb-4 h-16 w-16 text-gray-400">
                      <MapPin className="h-full w-full" />
                    </div>
                    <h3 className="mb-2 font-medium text-gray-900 text-lg">
                      {t('travel.noResults.title', 'No travel plans found')}
                    </h3>
                    <p className="text-gray-500">
                      {t(
                        'travel.noResults.description',
                        'Try adjusting your filters or create your first travel plan'
                      )}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Shared Plans Section */}
            {currentUser && shared.length > 0 && (
              <div className="mt-12">
                <h3 className="mb-6 font-bold text-2xl text-gray-900">
                  {t('travel.shared.title', 'Shared with me')}
                </h3>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {shared.map((plan) => (
                    <button
                      className="group cursor-pointer rounded-xl border border-blue-200 bg-blue-50 p-4 shadow-sm transition-all hover:border-blue-300 hover:shadow-md"
                      key={plan.id}
                      onClick={() =>
                        navigate({
                          to: '/travel/$planId',
                          params: { planId: plan.id },
                        })
                      }
                      type="button"
                    >
                      <div className="mb-2 flex items-center gap-2">
                        <Users className="h-4 w-4 text-blue-600" />
                        <span className="font-medium text-blue-600 text-xs">
                          {t('travel.shared.badge', 'Shared')}
                        </span>
                      </div>
                      <h3 className="mb-2 line-clamp-2 font-semibold text-gray-900">
                        {plan.title}
                      </h3>
                      {plan.destinations.length > 0 && (
                        <div className="mb-2 flex items-center gap-2 text-gray-600 text-sm">
                          <MapPin className="h-4 w-4 text-gray-400" />
                          <span className="line-clamp-1">
                            {plan.destinations.join(' • ')}
                          </span>
                        </div>
                      )}
                      <div className="text-gray-500 text-xs">
                        {formatDate(plan.startDate)} -{' '}
                        {formatDate(plan.endDate)}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Child Routes Outlet */}
        <Outlet />
      </PageLayout>
    </TravelPageSEO>
  );
};

export const Route = createFileRoute('/travel/')({
  component: TravelPage,
});
