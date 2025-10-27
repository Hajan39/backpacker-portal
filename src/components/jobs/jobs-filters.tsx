import type React from 'react';
import { useTranslation } from 'react-i18next';
import type { JobFilters } from '@/types/jobs';
import { useAppForm } from '../forms/form-context';

type JobsFiltersProps = {
  filters: JobFilters;
  onFilterChange: (field: keyof JobFilters, value: string) => void;
  onClearFilter: (field: keyof JobFilters) => void;
  onClearAllFilters: () => void;
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
};

export const JobsFilters: React.FC<JobsFiltersProps> = ({
  filters,
  onFilterChange,
  onClearFilter,
  onClearAllFilters,
  searchQuery,
  onSearchQueryChange,
}) => {
  const { t } = useTranslation();
  let accomodationProvided: string | undefined =
    filters.accommodation !== undefined ? '' : undefined;

  if (typeof accomodationProvided === 'string') {
    accomodationProvided = filters.accommodation ? 'provided' : 'not-provided';
  }

  const form = useAppForm({
    defaultValues: {
      location: filters.location || '',
      category: filters.category || '',
      duration: filters.duration || '',
      accommodation: accomodationProvided,
    },
    onSubmit: () => {
      // This form is for display only, not submission
    },
  });

  const hasActiveFilters = Boolean(
    filters.location ||
      filters.category ||
      filters.duration ||
      filters.accommodation !== undefined ||
      searchQuery.trim()
  );

  return (
    <div className="mb-8 rounded-xl border border-primary-100 bg-white p-6 shadow-lg">
      <h3 className="mb-4 font-semibold text-lg text-primary-800">
        {t('jobs.filters.title', 'Filters')}
      </h3>

      <div className="grid gap-4 md:grid-cols-4">
        <form.AppField name="location">
          {(field) => (
            <field.TextField
              label={t('jobs.filters.location', 'Location')}
              name="location"
              onChange={(e) => onFilterChange('location', e.target.value)}
              placeholder={t(
                'jobs.filters.locationPlaceholder',
                'City, country...'
              )}
              value={filters.location || ''}
            />
          )}
        </form.AppField>

        <form.AppField name="category">
          {(field) => (
            <field.Select
              label={t('jobs.filters.category', 'Category')}
              name="category"
              options={[
                {
                  value: '',
                  label: t('jobs.filters.allCategories', 'All categories'),
                },
                {
                  value: 'hospitality',
                  label: t(
                    'jobs.filters.categories.hospitality',
                    'Hospitality'
                  ),
                },
                {
                  value: 'agriculture',
                  label: t(
                    'jobs.filters.categories.agriculture',
                    'Agriculture'
                  ),
                },
                {
                  value: 'tourism',
                  label: t('jobs.filters.categories.tourism', 'Tourism'),
                },
                {
                  value: 'retail',
                  label: t('jobs.filters.categories.retail', 'Retail'),
                },
                {
                  value: 'construction',
                  label: t(
                    'jobs.filters.categories.construction',
                    'Construction'
                  ),
                },
                {
                  value: 'healthcare',
                  label: t('jobs.filters.categories.healthcare', 'Healthcare'),
                },
              ]}
            />
          )}
        </form.AppField>

        <form.AppField name="duration">
          {(field) => (
            <field.Select
              label={t('jobs.filters.duration', 'Duration')}
              name="duration"
              options={[
                {
                  value: '',
                  label: t('jobs.filters.allDurations', 'Všechny délky'),
                },
                {
                  value: '1-3 months',
                  label: t(
                    'jobs.filters.durationOptions.1-3months',
                    '1-3 měsíce'
                  ),
                },
                {
                  value: '3-6 months',
                  label: t(
                    'jobs.filters.durationOptions.3-6months',
                    '3-6 měsíců'
                  ),
                },
                {
                  value: '6+ months',
                  label: t(
                    'jobs.filters.durationOptions.6+months',
                    '6+ měsíců'
                  ),
                },
                {
                  value: 'permanent',
                  label: t(
                    'jobs.filters.durationOptions.permanent',
                    'Trvalá pozice'
                  ),
                },
              ]}
            />
          )}
        </form.AppField>

        <form.AppField name="accommodation">
          {(field) => (
            <field.Select
              label={t('jobs.filters.accommodation', 'Ubytování')}
              name="accommodation"
              options={[
                { value: '', label: t('jobs.filters.any', 'Jakékoli') },
                {
                  value: 'provided',
                  label: t('jobs.filters.accommodationProvided', 'Zahrnuto'),
                },
                {
                  value: 'not-provided',
                  label: t(
                    'jobs.filters.accommodationNotProvided',
                    'Nezahrnuto'
                  ),
                },
              ]}
            />
          )}
        </form.AppField>
      </div>

      {hasActiveFilters && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-gray-600 text-sm">
            {t('jobs.filters.active', 'Active:')}
          </span>
          {filters.location && (
            <form.Button
              className="inline-flex items-center gap-2 rounded-full bg-primary-50 px-3 py-1 text-primary-800 text-xs ring-1 ring-primary-200"
              onClick={() => onClearFilter('location')}
              type="button"
            >
              <span>
                {t('jobs.filters.activeFilters.location', 'Location:')}{' '}
                {filters.location}
              </span>
              <span aria-hidden>×</span>
            </form.Button>
          )}
          {filters.category && (
            <form.Button
              className="inline-flex items-center gap-2 rounded-full bg-secondary-50 px-3 py-1 text-secondary-800 text-xs ring-1 ring-secondary-200"
              onClick={() => onClearFilter('category')}
              type="button"
            >
              <span>
                {t('jobs.filters.activeFilters.category', 'Category:')}{' '}
                {filters.category}
              </span>
              <span aria-hidden>×</span>
            </form.Button>
          )}
          {filters.duration && (
            <form.Button
              className="inline-flex items-center gap-2 rounded-full bg-info-50 px-3 py-1 text-info-800 text-xs ring-1 ring-info-200"
              onClick={() => onClearFilter('duration')}
              type="button"
            >
              <span>
                {t('jobs.filters.activeFilters.duration', 'Duration:')}{' '}
                {filters.duration}
              </span>
              <span aria-hidden>×</span>
            </form.Button>
          )}
          {typeof filters.accommodation !== 'undefined' && (
            <form.Button
              className="inline-flex items-center gap-2 rounded-full bg-success-50 px-3 py-1 text-success-800 text-xs ring-1 ring-success-200"
              onClick={() => onClearFilter('accommodation')}
              type="button"
            >
              <span>
                {t(
                  'jobs.filters.activeFilters.accommodation',
                  'Accommodation:'
                )}{' '}
                {filters.accommodation
                  ? t(
                      'jobs.filters.activeFilters.accommodationValues.provided',
                      'included'
                    )
                  : t(
                      'jobs.filters.activeFilters.accommodationValues.not-provided',
                      'not included'
                    )}
              </span>
              <span aria-hidden>×</span>
            </form.Button>
          )}
          {searchQuery.trim() && (
            <form.Button
              className="inline-flex items-center gap-2 rounded-full bg-gray-100 px-3 py-1 text-gray-800 text-xs ring-1 ring-gray-200"
              onClick={() => onSearchQueryChange('')}
              type="button"
            >
              <span>
                {t('jobs.filters.activeFilters.search', 'Search:')} "
                {searchQuery.trim()}"
              </span>
              <span aria-hidden>×</span>
            </form.Button>
          )}
          <form.Button
            className="ml-auto inline-flex items-center rounded-md bg-gray-50 px-3 py-1.5 text-gray-700 text-xs ring-1 ring-gray-200 hover:bg-gray-100"
            onClick={onClearAllFilters}
            type="button"
          >
            {t('jobs.filters.clearAll', 'Clear all')}
          </form.Button>
        </div>
      )}
    </div>
  );
};
