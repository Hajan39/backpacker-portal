import { useNavigate } from '@tanstack/react-router';
import type { Timestamp } from 'firebase/firestore';
import i18n from 'i18next';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useJobs } from '../../contexts/jobs/jobs-context';
import { useUser } from '../../contexts/user/user-context';
import type { JobFilters } from '../../types/jobs';
import { hasAnyRole } from '../../utils/auth-utils';
import { ErrorMessage } from '../common/error-message';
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

  const onAccomodationChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    switch (value) {
      case 'provided':
        handleFilterChange('accommodation', 'true');
        break;
      case 'not-provided':
        handleFilterChange('accommodation', 'false');
        break;
      default:
        handleFilterChange('accommodation', '');
        break;
    }
  };

  const handleFilterChange = (field: keyof JobFilters, value: string) => {
    const newFilters = {
      ...filters,
      [field]: value || undefined,
    };
    setFilters(newFilters);
    getAllJobs(newFilters);
  };

  const formatDate = (date: Timestamp): string => {
    try {
      const dateObj = date.toDate();

      // Check if the date is valid
      if (Number.isNaN(dateObj.getTime())) {
        return `${t('common.invalidDate', 'Neplatné datum')} ${JSON.stringify(date)}`;
      }

      return new Intl.DateTimeFormat(i18n.language, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(dateObj);
    } catch (error) {
      console.error('Error formatting date:', error, 'Input date:', date);
      return t('common.invalidDate', 'Neplatné datum');
    }
  };

  const handleCreateJob = () => {
    navigate({ to: '/jobs/create' });
  };

  const handleJobDetails = (jobId: string) => {
    navigate({ to: `/jobs/${jobId}` });
  };

  const accommodationValue = useMemo(() => {
    if (filters.accommodation === undefined) {
      return '';
    }
    return filters.accommodation ? 'provided' : 'not-provided';
  }, [filters.accommodation]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-primary-50/20 py-8">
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

          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="flex-1">
              <input
                className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                placeholder={t(
                  'jobs.searchPlaceholder',
                  'Hledat v nabídkách...'
                )}
                type="text"
                value={searchQuery}
              />
            </div>
            <Button disabled={loading} onClick={handleSearch}>
              {t('jobs.search', 'Hledat')}
            </Button>
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className="mb-6">
            <ErrorMessage message={error} onDismiss={clearError} />
          </div>
        )}

        {/* Filters */}
        <div className="mb-8 rounded-xl border border-gray-100 bg-white p-6 shadow-lg">
          <h3 className="mb-4 font-semibold text-gray-900 text-lg">
            {t('jobs.filters.title', 'Filtry')}
          </h3>

          <div className="grid gap-4 md:grid-cols-4">
            <div>
              <label
                className="mb-2 block font-medium text-gray-700 text-sm"
                htmlFor="location"
              >
                {t('jobs.filters.location', 'Lokace')}
              </label>
              <input
                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                id="location"
                onChange={(e) => handleFilterChange('location', e.target.value)}
                placeholder={t('jobs.filters.allLocations', 'Všechny lokace')}
                type="text"
                value={filters.location || ''}
              />
            </div>

            <div>
              <label
                className="mb-2 block font-medium text-gray-700 text-sm"
                htmlFor="category"
              >
                {t('jobs.filters.category', 'Kategorie')}
              </label>
              <select
                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                id="category"
                onChange={(e) => handleFilterChange('category', e.target.value)}
                value={filters.category || ''}
              >
                <option value="">
                  {t('jobs.filters.allCategories', 'Všechny kategorie')}
                </option>
                <option value="hospitality">Hospitality</option>
                <option value="agriculture">Agriculture</option>
                <option value="tourism">Tourism</option>
                <option value="retail">Retail</option>
                <option value="construction">Construction</option>
                <option value="healthcare">Healthcare</option>
              </select>
            </div>

            <div>
              <label
                className="mb-2 block font-medium text-gray-700 text-sm"
                htmlFor="duration"
              >
                {t('jobs.filters.duration', 'Délka trvání')}
              </label>
              <select
                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                id="duration"
                onChange={(e) => handleFilterChange('duration', e.target.value)}
                value={filters.duration || ''}
              >
                <option value="">
                  {t('jobs.filters.allDurations', 'Všechny délky')}
                </option>
                <option value="1-3 months">1-3 měsíce</option>
                <option value="3-6 months">3-6 měsíců</option>
                <option value="6+ months">6+ měsíců</option>
                <option value="permanent">Trvalá pozice</option>
              </select>
            </div>

            <div>
              <label
                className="mb-2 block font-medium text-gray-700 text-sm"
                htmlFor="accommodation"
              >
                {t('jobs.filters.accommodation', 'Ubytování')}
              </label>
              <select
                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                id="accommodation"
                onChange={onAccomodationChange}
                value={accommodationValue}
              >
                <option value="">{t('jobs.filters.any', 'Jakékoli')}</option>
                <option value="provided">
                  {t('jobs.filters.accommodationProvided', 'Zahrnuto')}
                </option>
                <option value="not-provided">
                  {t('jobs.filters.accommodationNotProvided', 'Nezahrnuto')}
                </option>
              </select>
            </div>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-blue-600 border-b-2" />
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
                <div
                  className="group rounded-xl border border-gray-100 bg-white p-6 shadow-lg transition-all hover:border-primary-200 hover:shadow-xl hover:shadow-primary-500/10"
                  key={job.id}
                >
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between">
                    <div className="flex-1">
                      <div className="mb-3">
                        <h3 className="font-bold text-gray-900 text-xl">
                          {job.title}
                        </h3>
                        <p className="mt-1 font-medium text-primary-600">{job.company}</p>
                      </div>
                      <div className="mb-2 flex items-center justify-end">
                        {/* Show "New" badge for jobs created in last 7 days */}
                        {(() => {
                          try {
                            const createdDate = job.createdAt.toDate();
                            return (
                              !Number.isNaN(createdDate.getTime()) &&
                              Date.now() - createdDate.getTime() <
                              7 * 24 * 60 * 60 * 1000
                            );
                          } catch {
                            return false;
                          }
                        })() && (
                            <span className="ml-3 rounded-full bg-gradient-to-r from-success-500 to-success-600 px-3 py-1 font-semibold text-white text-xs shadow-sm">
                              {t('jobs.badge.new', 'Nové')}
                            </span>
                          )}
                      </div>

                      <div className="mb-3 flex flex-wrap items-center text-gray-600 text-sm">
                        <span className="mr-4 flex items-center">
                          <svg
                            className="mr-1 h-4 w-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <title>Location</title>
                            <path
                              d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                            />
                            <path
                              d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                            />
                          </svg>
                          {job.location}
                        </span>
                        <span className="mr-4 flex items-center">
                          <svg
                            className="mr-1 h-4 w-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <title>Duration</title>
                            <path
                              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                            />
                          </svg>
                          {job.duration}
                        </span>
                        <span className="mr-4 flex items-center">
                          <svg
                            className="mr-1 h-4 w-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <title>Company</title>
                            <path
                              d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                            />
                          </svg>
                          {job.company}
                        </span>
                        {job.accommodation && (
                          <span className="mr-4 flex items-center">
                            <svg
                              className="mr-1 h-4 w-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <title>Accommodation</title>
                              <path
                                d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2 2z"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                              />
                              <path
                                d="M8 21v-4a2 2 0 012-2h4a2 2 0 012 2v4"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                              />
                            </svg>
                            {t(
                              'jobs.accommodationIncluded',
                              'Ubytování zahrnuto'
                            )}
                          </span>
                        )}
                      </div>

                      <p className="mb-4 line-clamp-3 text-gray-600">
                        {job.description}
                      </p>

                      <div className="flex flex-wrap gap-2">
                        <span className="rounded-full bg-blue-100 px-3 py-1 font-medium text-blue-800 text-xs">
                          {job.category}
                        </span>
                        {job.tags.slice(0, 3).map((tag) => (
                          <span
                            className="rounded-full bg-gray-100 px-3 py-1 font-medium text-gray-800 text-xs"
                            key={tag}
                          >
                            {tag}
                          </span>
                        ))}
                        {job.tags.length > 3 && (
                          <span className="rounded-full bg-gray-100 px-3 py-1 font-medium text-gray-800 text-xs">
                            +{job.tags.length - 3} {t('jobs.moreTags', 'více')}
                          </span>
                        )}
                      </div>

                      <div className="mt-3 text-gray-500 text-xs">
                        {t('jobs.createdAt', 'Vytvořeno')}:{' '}
                        {formatDate(job.createdAt)}
                      </div>
                    </div>

                    <div className="mt-4 flex flex-col gap-3 md:mt-0 md:ml-6">
                      <div className="rounded-lg bg-gradient-to-r from-primary-500 to-primary-600 p-3 text-center shadow-sm">
                        <div className="font-bold text-white text-lg">
                          {job.salary}
                        </div>
                      </div>
                      <Button
                        onClick={() => handleJobDetails(job.id)}
                        size="sm"
                        variant="outline"
                        className="w-full"
                      >
                        {t('jobs.viewDetails', 'Zobrazit detail')}
                      </Button>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full">
                <div className="rounded-xl border border-gray-200 bg-gradient-to-br from-gray-50 to-white p-12 text-center">
                  <div className="mb-6 inline-flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-gray-100 to-gray-200">
                    <svg className="h-8 w-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <title>No results</title>
                      <path d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2-2v2m8 0V6a2 2 0 012 2v6a2 2 0 01-2 2H6a2 2 0 01-2-2V8a2 2 0 012-2V6" strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} />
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
