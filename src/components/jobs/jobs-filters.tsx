import type React from 'react';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { JobFilters } from '../../types/jobs';

interface JobsFiltersProps {
    filters: JobFilters;
    onFilterChange: (field: keyof JobFilters, value: string) => void;
    onClearFilter: (field: keyof JobFilters) => void;
    onClearAllFilters: () => void;
    searchQuery: string;
    onSearchQueryChange: (query: string) => void;
}

export const JobsFilters: React.FC<JobsFiltersProps> = ({
    filters,
    onFilterChange,
    onClearFilter,
    onClearAllFilters,
    searchQuery,
    onSearchQueryChange,
}) => {
    const { t } = useTranslation();

    const accommodationValue = useMemo(() => {
        if (filters.accommodation === undefined) {
            return '';
        }
        return filters.accommodation ? 'provided' : 'not-provided';
    }, [filters.accommodation]);

    const hasActiveFilters = Boolean(
        filters.location ||
        filters.category ||
        filters.duration ||
        filters.accommodation !== undefined ||
        searchQuery.trim()
    );

    return (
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
                        onChange={(e) => onFilterChange('location', e.target.value)}
                        placeholder={t('jobs.filters.locationPlaceholder', 'Město, země...')}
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
                        onChange={(e) => onFilterChange('category', e.target.value)}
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
                        onChange={(e) => onFilterChange('duration', e.target.value)}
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
                        onChange={(e) => {
                            const value = e.target.value;
                            switch (value) {
                                case 'provided':
                                    onFilterChange('accommodation', 'true');
                                    break;
                                case 'not-provided':
                                    onFilterChange('accommodation', 'false');
                                    break;
                                default:
                                    onFilterChange('accommodation', '');
                                    break;
                            }
                        }}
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

            {hasActiveFilters && (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                    <span className="mr-1 text-gray-600 text-sm">Active:</span>
                    {filters.location && (
                        <button
                            className="inline-flex items-center gap-2 rounded-full bg-primary-50 px-3 py-1 text-primary-800 text-xs ring-1 ring-primary-200"
                            onClick={() => onClearFilter('location')}
                            type="button"
                        >
                            <span>Location: {filters.location}</span>
                            <span aria-hidden>×</span>
                        </button>
                    )}
                    {filters.category && (
                        <button
                            className="inline-flex items-center gap-2 rounded-full bg-secondary-50 px-3 py-1 text-secondary-800 text-xs ring-1 ring-secondary-200"
                            onClick={() => onClearFilter('category')}
                            type="button"
                        >
                            <span>Category: {filters.category}</span>
                            <span aria-hidden>×</span>
                        </button>
                    )}
                    {filters.duration && (
                        <button
                            className="inline-flex items-center gap-2 rounded-full bg-info-50 px-3 py-1 text-info-800 text-xs ring-1 ring-info-200"
                            onClick={() => onClearFilter('duration')}
                            type="button"
                        >
                            <span>Duration: {filters.duration}</span>
                            <span aria-hidden>×</span>
                        </button>
                    )}
                    {typeof filters.accommodation !== 'undefined' && (
                        <button
                            className="inline-flex items-center gap-2 rounded-full bg-success-50 px-3 py-1 text-success-800 text-xs ring-1 ring-success-200"
                            onClick={() => onClearFilter('accommodation')}
                            type="button"
                        >
                            <span>Accommodation: {filters.accommodation ? 'provided' : 'not-provided'}</span>
                            <span aria-hidden>×</span>
                        </button>
                    )}
                    {searchQuery.trim() && (
                        <button
                            className="inline-flex items-center gap-2 rounded-full bg-gray-100 px-3 py-1 text-gray-800 text-xs ring-1 ring-gray-200"
                            onClick={() => onSearchQueryChange('')}
                            type="button"
                        >
                            <span>Search: "{searchQuery.trim()}"</span>
                            <span aria-hidden>×</span>
                        </button>
                    )}
                    <button
                        className="ml-auto inline-flex items-center rounded-md bg-gray-50 px-3 py-1.5 text-xs text-gray-700 ring-1 ring-gray-200 hover:bg-gray-100"
                        onClick={onClearAllFilters}
                        type="button"
                    >
                        Clear all
                    </button>
                </div>
            )}
        </div>
    );
};