import { useAnalytics } from '@hooks/use-analytics';
import { useAuth } from '@contexts/auth/auth-context';
import { JobsService } from '@services/jobs/jobs-service';
import { JobCard } from '@jobs/job-card';
import { MainPageLayout } from '@components/layouts/main-page-layout';
import { Briefcase } from 'lucide-react';
import type React from 'react';
import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { canInteract } from '@/utils/auth-utils';
import { JobsPageSEO } from '../../components/seo/seo-wrapper';
import { JobFilters } from '../../types/jobs';
import { FilterInput } from '@/components/common/filter-input';
import { FilterSelect } from '@/components/common/filter-select';
import { EmptyState } from '@/components/common/empty-state';
import { ResultsGrid } from '@/components/common/results-grid';
import { useNavigate } from '@tanstack/react-router';

import type { ActiveFilter } from '@/components/common/active-filters';

const JobOffersPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { trackSearch } = useAnalytics();


  const [searchQuery, setSearchQuery] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [filters, setFilters] = useState<JobFilters>({});
  const [showFilters, setShowFilters] = useState(false);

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

  const handleCreateJob = () => {
    if (!canInteractWithJobs) {
      // Show login prompt for unauthenticated users
      navigate({ to: '/' });
      return;
    }
    navigate({ to: '/me/jobs/create' });
  };

  const handleJobDetails = (jobId: string) => {
    navigate({ to: '/marketplace/jobs/$jobId', params: { jobId } });
  };

  const hasActiveFilters =
    Object.values(filters).some(Boolean) || searchQuery.trim();

  const clearFilters = () => {
    setFilters({});
    setSearchQuery('');
    setAppliedQuery('');
  };

  // Create active filters array for display
  const activeFilters = useMemo<ActiveFilter[]>(() => {
    const result: ActiveFilter[] = [];

    if (appliedQuery.trim()) {
      result.push({
        label: t('common.search', 'Search'),
        value: appliedQuery,
        onRemove: () => {
          setSearchQuery('');
          setAppliedQuery('');
        },
      });
    }

    if (filters.location) {
      result.push({
        label: t('jobs.filters.location', 'Location'),
        value: filters.location,
        onRemove: () =>
          setFilters((prev) => {
            const { location, ...rest } = prev;
            return rest;
          }),
      });
    }

    if (filters.category) {
      result.push({
        label: t('jobs.filters.category', 'Category'),
        value: filters.category,
        onRemove: () =>
          setFilters((prev) => {
            const { category, ...rest } = prev;
            return rest;
          }),
      });
    }

    if (filters.duration) {
      const durationLabels: Record<string, string> = {
        SHORT_TERM: t('jobs.duration.shortTerm', 'Short Term'),
        LONG_TERM: t('jobs.duration.longTerm', 'Long Term'),
        SEASONAL: t('jobs.duration.seasonal', 'Seasonal'),
      };
      result.push({
        label: t('jobs.filters.duration', 'Duration'),
        value: durationLabels[filters.duration] || filters.duration,
        onRemove: () =>
          setFilters((prev) => {
            const { duration, ...rest } = prev;
            return rest;
          }),
      });
    }

    return result;
  }, [filters, appliedQuery, t]);

  // Filter content for MainPageLayout
  const filtersContent = (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      <FilterInput
        id="location-filter"
        label={t('jobs.filters.location', 'Location')}
        onChange={(value) =>
          setFilters((prev) => ({
            ...prev,
            location: value,
          }))
        }
        placeholder="e.g. Prague"
        value={filters.location || ''}
      />

      <FilterInput
        id="category-filter"
        label={t('jobs.filters.category', 'Category')}
        onChange={(value) =>
          setFilters((prev) => ({
            ...prev,
            category: value,
          }))
        }
        placeholder="e.g. Hospitality"
        value={filters.category || ''}
      />

      <FilterSelect
        id="duration-filter"
        label={t('jobs.filters.duration', 'Duration')}
        onChange={(value) =>
          setFilters((prev) => ({
            ...prev,
            duration: value,
          }))
        }
        options={[
          { value: 'SHORT_TERM', label: t('jobs.duration.shortTerm', 'Short Term') },
          { value: 'LONG_TERM', label: t('jobs.duration.longTerm', 'Long Term') },
          { value: 'SEASONAL', label: t('jobs.duration.seasonal', 'Seasonal') },
        ]}
        value={filters.duration || ''}
      />
    </div>
  );

  const createButton = currentUser ? {
    label: t('jobs.createNew', 'Add offer'),
    onClick: handleCreateJob
  } : undefined;

  return (
    <JobsPageSEO>
      <MainPageLayout
        title={t('jobs.title', 'Job offers')}
        description={t('marketplace.jobs.description', 'Find work while traveling or find workers')}
        searchQuery={searchQuery}
        onSearchChange={(value: string) => setSearchQuery(value)}
        onSearchKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => e.key === 'Enter' && handleSearch()}
        searchPlaceholder={t('jobs.search.placeholder', 'Search jobs...')}
        showFilters={showFilters}
        onToggleFilters={() => setShowFilters(!showFilters)}
        filtersContent={filtersContent}
        hasActiveFilters={Boolean(hasActiveFilters)}
        onClearFilters={clearFilters}
        activeFilters={activeFilters}
        createButton={createButton}
        resultsCount={jobs.length}
        resultsLabel={t('jobs.results', 'Showing {{count}} job offers', { count: jobs.length })}
        loading={jobsLoading}
        error={isError ? (error as Error)?.message || t('common.error', 'Something went wrong') : undefined}
        usePageLayout={true}
      >
        <ResultsGrid>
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
            <EmptyState
              action={
                currentUser
                  ? {
                      label: t('jobs.createFirst', 'Create the first job offer'),
                      onClick: handleCreateJob,
                    }
                  : undefined
              }
              description={t('jobs.noResults.description', 'Try adjusting your filters or check back later')}
              icon={Briefcase}
              title={t('jobs.noResults.title', 'No job offers found')}
            />
          )}
        </ResultsGrid>

        {/* Refresh button for when there are results */}
        {jobs.length > 0 && (
          <div className="mt-8 text-center">
            <button className="text-sm text-primary-600 underline" onClick={() => refetch()} type="button">
              {t('common.refresh', 'Refresh')}
            </button>
          </div>
        )}
      </MainPageLayout>
    </JobsPageSEO>
  );
};

export default JobOffersPage;
