import { useAnalytics } from '@hooks/use-analytics';
import { useAuth } from '@contexts/auth/auth-context';
import { JobsService } from '@services/jobs/jobs-service';
import { useUser } from '@contexts/user/user-context';
import { JobCard } from '@jobs/job-card';
import { JobsFilters } from '@jobs/jobs-filters';
import { useNavigate } from '@tanstack/react-router';
import { Button } from '@ui/button';
import { Filter as FilterIcon, Plus, Search } from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { canCreate, canInteract, hasAnyRole } from '@/utils/auth-utils';
import { ErrorMessage } from '../../common/error-message';
import { JobsPageSEO } from '../../seo/seo-wrapper';
import { JobFilters } from '../../../types/jobs';

const JobOffersPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { profile } = useUser();
  const { trackSearch } = useAnalytics();


  const [searchQuery, setSearchQuery] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [filters, setFilters] = useState<JobFilters>({});
  const [showFilters, setShowFilters] = useState(false);

  // Check if user can create jobs
  const canCreateJobs =
    canCreate(currentUser) && hasAnyRole(profile, ['JOB_POSTER', 'ADMIN']);

  // Check if user can interact with jobs
  const canInteractWithJobs = canInteract(currentUser);

  const {
    data: jobs = [],
    isLoading: jobsLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['jobs', filters, appliedQuery],
    queryFn: () =>
      JobsService.getAllJobs({
        ...filters,
        title: appliedQuery || undefined,
      }),
  });

  const handleSearch = () => {
    const trimmedQuery = searchQuery.trim();
    setAppliedQuery(trimmedQuery);

    // Track search if query is not empty
    if (trimmedQuery) {
      trackSearch(trimmedQuery, 'jobs');
    }
  };

  const clearFilter = (field: keyof JobFilters) => {
    const newFilters: JobFilters = { ...filters };
    delete (newFilters as Record<keyof JobFilters, unknown>)[field];
    setFilters(newFilters);
  };

  const clearAllFilters = () => {
    setFilters({});
    setSearchQuery('');
    setAppliedQuery('');
  };

  const handleFilterChange = (field: keyof JobFilters, value: string) => {
    const newFilters: JobFilters = {
      ...filters,
      [field]: value || undefined,
    };
    setFilters(newFilters);
  };

  const handleCreateJob = () => {
    if (!canInteractWithJobs) {
      // Show login prompt for unauthenticated users
      navigate({ to: '/' });
      return;
    }
    navigate({ to: '/marketplace/jobs/create' });
  };

  const handleJobDetails = (jobId: string) => {
    navigate({ to: '/marketplace/jobs/$jobId', params: { jobId } });
  };

  const hasActiveFilters =
    Object.values(filters).some(Boolean) || searchQuery.trim();

  return (
    <JobsPageSEO>
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="mb-8 text-center">
            <h1 className="mb-4 font-bold text-4xl text-gray-900">
              {t('jobs.title', 'Job offers')}
            </h1>
            <p className="mx-auto max-w-2xl text-gray-600 text-lg">
              {t(
                'marketplace.jobs.description',
                'Find work while traveling or find workers'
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
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                placeholder={t('jobs.search.placeholder', 'Search jobs...')}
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
                {t('jobs.filters.title', 'Filters')}
              </button>
              {canCreateJobs && (
                <Button
                  className="flex items-center gap-2"
                  onClick={handleCreateJob}
                >
                  <Plus className="h-4 w-4" />
                  {t('jobs.createNew', 'Add offer')}
                </Button>
              )}
            </div>
          </div>

          {/* Error Display */}
          {isError && (
            <div className="mb-6">
              <ErrorMessage message={(error as Error)?.message || t('common.error', 'Something went wrong')} />
              <div className="mt-2">
                <button className="text-sm text-primary-600 underline" onClick={() => refetch()} type="button">
                  {t('common.retry', 'Retry')}
                </button>
              </div>
            </div>
          )}

          {/* Filters */}
          {showFilters && (
            <div className="mb-6">
              <JobsFilters
                filters={filters}
                onClearAllFilters={clearAllFilters}
                onClearFilter={(field: keyof JobFilters) => clearFilter(field)}
                onFilterChange={(field: keyof JobFilters, value: string) => handleFilterChange(field, value)}
                onSearchQueryChange={setSearchQuery}
                searchQuery={searchQuery}
              />
            </div>
          )}

          {/* Results Count and Clear Filters */}
          <div className="mb-6 flex items-center justify-between">
            <p className="text-gray-600 text-sm">
              {t('jobs.results', 'Showing {{count}} jobs', {
                count: jobs.length,
              })}
            </p>
            {hasActiveFilters && (
              <button
                className="text-primary-600 text-sm hover:text-primary-700"
                onClick={clearAllFilters}
                type="button"
              >
                {t('jobs.filters.clearAll', 'Clear all filters')}
              </button>
            )}
          </div>

          {/* Loading State */}
          {jobsLoading && (
            <div className="flex items-center justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-primary-600 border-b-2" />
              <span className="ml-3 text-gray-600">
                {t('common.loading', 'Loading...')}
              </span>
            </div>
          )}

          {/* Job Cards */}
          {!jobsLoading && (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {jobs.length > 0 ? (
                jobs.map((job) => (
                  <JobCard
                    canInteract={canInteractWithJobs}
                    job={job}
                    key={job.id}
                    onViewDetails={handleJobDetails}
                  />
                ))
              ) : (
                <div className="col-span-full">
                  <div className="rounded-xl border border-gray-200 bg-white p-12 text-center">
                    <div className="mb-6 inline-flex h-20 w-20 items-center justify-center rounded-full bg-gray-200">
                      <svg
                        className="h-8 w-8 text-gray-400"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <title>No results</title>
                        <path
                          d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2-2v2m8 0V6a2 2 0 012 2v6a2 2 0 01-2 2H6a2 2 0 01-2-2V8a2 2 0 012-2V6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={1.5}
                        />
                      </svg>
                    </div>
                    <h3 className="mb-3 font-bold text-gray-900 text-xl">
                      {t('jobs.noResults', 'No offers found')}
                    </h3>
                    <p className="mb-6 text-gray-600">
                      {t(
                        'jobs.noResultsDescription',
                        'Try changing filters or search term'
                      )}
                    </p>
                    {canCreateJobs && (
                      <Button onClick={handleCreateJob}>
                        {t('jobs.createFirst', 'Create first offer')}
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </JobsPageSEO>
  );
};

export default JobOffersPage;
