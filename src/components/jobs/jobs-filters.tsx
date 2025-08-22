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
        {t('jobs.filters.title', 'Filtry')}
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
                  label: t('jobs.filters.allCategories', 'Všechny kategorie'),
                },
                { value: 'hospitality', label: 'Hospitality' },
                { value: 'agriculture', label: 'Agriculture' },
                { value: 'tourism', label: 'Tourism' },
                { value: 'retail', label: 'Retail' },
                { value: 'construction', label: 'Construction' },
                { value: 'healthcare', label: 'Healthcare' },
              ]}
            />
          )}
        </form.AppField>

        <form.AppField name="duration">
          {(field) => (
            <field.Select
              label={t('jobs.filters.duration', 'Délka trvání')}
              name="duration"
              options={[
                {
                  value: '',
                  label: t('jobs.filters.allDurations', 'Všechny délky'),
                },
                { value: '1-3 months', label: '1-3 měsíce' },
                { value: '3-6 months', label: '3-6 měsíců' },
                { value: '6+ months', label: '6+ měsíců' },
                { value: 'permanent', label: 'Trvalá pozice' },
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
          <span className="mr-1 text-gray-600 text-sm">Active:</span>
          {filters.location && (
            <form.Button
              className="inline-flex items-center gap-2 rounded-full bg-primary-50 px-3 py-1 text-primary-800 text-xs ring-1 ring-primary-200"
              onClick={() => onClearFilter('location')}
              type="button"
            >
              <span>Location: {filters.location}</span>
              <span aria-hidden>×</span>
            </form.Button>
          )}
          {filters.category && (
            <form.Button
              className="inline-flex items-center gap-2 rounded-full bg-secondary-50 px-3 py-1 text-secondary-800 text-xs ring-1 ring-secondary-200"
              onClick={() => onClearFilter('category')}
              type="button"
            >
              <span>Category: {filters.category}</span>
              <span aria-hidden>×</span>
            </form.Button>
          )}
          {filters.duration && (
            <form.Button
              className="inline-flex items-center gap-2 rounded-full bg-info-50 px-3 py-1 text-info-800 text-xs ring-1 ring-info-200"
              onClick={() => onClearFilter('duration')}
              type="button"
            >
              <span>Duration: {filters.duration}</span>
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
                Accommodation:{' '}
                {filters.accommodation ? 'provided' : 'not-provided'}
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
              <span>Search: "{searchQuery.trim()}"</span>
              <span aria-hidden>×</span>
            </form.Button>
          )}
          <form.Button
            className="ml-auto inline-flex items-center rounded-md bg-gray-50 px-3 py-1.5 text-gray-700 text-xs ring-1 ring-gray-200 hover:bg-gray-100"
            onClick={onClearAllFilters}
            type="button"
          >
            Clear all
          </form.Button>
        </div>
      )}
    </div>
  );
};
