import { useNavigate } from '@tanstack/react-router';
import type React from 'react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useJobs } from '../../contexts/jobs/jobs-context';
import { useUser } from '../../contexts/user/user-context';
import type { JobFilters } from '../../types/jobs';
import { hasAnyRole } from '../../utils/auth-utils';
import { ErrorMessage } from '../common/error-message';
import { JobCard, JobsFilters, JobsSearch } from '../jobs';
import { Button } from '../ui';

const JobOffersPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { profile } = useUser();
  const { jobs, loading, error, getAllJobs, clearError } = useJobs();

  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<JobFilters>({});

  // Check if user can create jobs
  const canCreateJobs = hasAnyRole(profile, ['JOB_POSTER', 'ADMIN']);

  // Load jobs on component mount
  useEffect(() => {
    getAllJobs();
  }, [getAllJobs]);

  const handleSearch = () => {
    const searchFilters: JobFilters = {
      ...filters,
      search: searchQuery.trim() || undefined,
    };
    getAllJobs(searchFilters);
  };

  const clearFilter = (field: keyof JobFilters) => {
    const newFilters: JobFilters = { ...filters };
    delete (newFilters as Record<string, unknown>)[field];
    setFilters(newFilters);
    getAllJobs(newFilters);
  };

  const clearAllFilters = () => {
    setFilters({});
    setSearchQuery('');
    getAllJobs({});
  };

  const handleFilterChange = (field: keyof JobFilters, value: string) => {
    const newFilters = {
      ...filters,
      [field]: value || undefined,
    };
    setFilters(newFilters);
    getAllJobs(newFilters);
  };

  const handleCreateJob = () => {
    navigate({ to: '/jobs/create' });
  };

  const handleJobDetails = (jobId: string) => {
    navigate({ to: '/jobs/$jobId', params: { jobId } });
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="mb-4 flex items-start justify-between">
            <div>
              <h1 className="font-bold text-3xl text-gray-900">
                {t('jobs.title', 'Pracovní nabídky')}
              </h1>
              <p className="mt-2 text-gray-600 text-lg">
                {t(
                  'jobs.description',
                  'Najděte skvělé pracovní příležitosti po celém světě'
                )}
              </p>
            </div>
            {canCreateJobs && (
              <Button onClick={handleCreateJob}>
                {t('jobs.createNew', 'Přidat nabídku')}
              </Button>
            )}
          </div>

          <JobsSearch
            loading={loading}
            onSearch={handleSearch}
            onSearchQueryChange={setSearchQuery}
            searchQuery={searchQuery}
          />
        </div>

        {/* Error Display */}
        {error && (
          <div className="mb-6">
            <ErrorMessage message={error} onDismiss={clearError} />
          </div>
        )}

        {/* Filters */}
        <JobsFilters
          filters={filters}
          onClearAllFilters={clearAllFilters}
          onClearFilter={clearFilter}
          onFilterChange={handleFilterChange}
          onSearchQueryChange={setSearchQuery}
          searchQuery={searchQuery}
        />

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-primary-600 border-b-2" />
            <span className="ml-3 text-gray-600">
              {t('common.loading', 'Načítání...')}
            </span>
          </div>
        )}

        {/* Job Cards */}
        {!loading && (
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3">
            {jobs.length > 0 ? (
              jobs.map((job) => (
                <JobCard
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
                    {t('jobs.noResults', 'Žádné nabídky nebyly nalezeny')}
                  </h3>
                  <p className="mb-6 text-gray-600">
                    {t(
                      'jobs.noResultsDescription',
                      'Zkuste změnit filtry nebo hledaný výraz'
                    )}
                  </p>
                  {canCreateJobs && (
                    <Button onClick={handleCreateJob}>
                      {t('jobs.createFirst', 'Vytvořit první nabídku')}
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default JobOffersPage;
