import { useTranslation } from 'react-i18next';
import { Filter as FilterIcon, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageLayout } from '@/components/common/page-layout';
import { SearchBar } from '@/components/common/search-bar';
import { ActiveFilters, type ActiveFilter } from '@/components/common/active-filters';
import type * as React from 'react';

/**
 * Unified layout component for main pages (marketplace, listings, community)
 * Provides consistent header, search, filters, and content structure
 */

export interface MainPageLayoutProps {
  // Page configuration
  title: string;
  description?: string;
  usePageLayout?: boolean; // Whether to use PageLayout wrapper
  className?: string;

  // Header actions
  createButton?: {
    label: string;
    onClick: () => void;
  };

  // Search & Filtering
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  onSearchKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  searchPlaceholder?: string;

  showFilters?: boolean;
  onToggleFilters?: () => void;
  filtersContent?: React.ReactNode;
  hasActiveFilters?: boolean;
  onClearFilters?: () => void;
  activeFilters?: ActiveFilter[]; // Active filters to display when filters are hidden

  // Content
  resultsCount?: number;
  resultsLabel?: string;
  loading?: boolean;
  error?: string | null;
  sidebar?: React.ReactNode; // Optional sidebar content
  children: React.ReactNode;

  // Additional content
  headerExtra?: React.ReactNode;
  beforeContent?: React.ReactNode;
  afterContent?: React.ReactNode;
}

export const MainPageLayout: React.FC<MainPageLayoutProps> = ({
  title,
  description,
  usePageLayout = true,
  className = '',
  createButton,
  searchQuery = '',
  onSearchChange,
  onSearchKeyDown,
  searchPlaceholder,
  showFilters = false,
  onToggleFilters,
  filtersContent,
  hasActiveFilters = false,
  onClearFilters,
  activeFilters = [],
  resultsCount,
  resultsLabel,
  loading = false,
  error,
  children,
  headerExtra,
  beforeContent,
  afterContent,
  sidebar,
}) => {
  const { t } = useTranslation();

  const content = (
    <div className={usePageLayout ? `py-8 ${className}` : `min-h-screen bg-gray-50 py-8 ${className}`}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header - only show if not using PageLayout wrapper */}
        {!usePageLayout && (
          <div className="mb-8 flex items-center justify-between">
            <div>
              <h1 className="font-bold text-3xl text-gray-900 mb-2">
                {title}
              </h1>
              {description && (
                <p className="text-gray-600">
                  {description}
                </p>
              )}
            </div>
            <div className="flex items-center gap-3">
              {headerExtra}
              {createButton && (
                <Button
                  onClick={createButton.onClick}
                  className="flex items-center gap-2"
                >
                  <Plus className="h-5 w-5" />
                  {createButton.label}
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Header actions when using PageLayout - only headerExtra */}
        {usePageLayout && headerExtra && (
          <div className="mb-6 flex items-center justify-end gap-3">
            {headerExtra}
          </div>
        )}

        {/* Search and Actions Bar */}
        {(onSearchChange || onToggleFilters || createButton) && (
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            {/* Search Bar */}
            {onSearchChange && (
              <SearchBar
                onSearchChange={onSearchChange}
                onSearchKeyDown={onSearchKeyDown}
                placeholder={searchPlaceholder}
                searchQuery={searchQuery}
              />
            )}

            {/* Action Buttons */}
            <div className="flex gap-3">
              {onToggleFilters && (
                <button
                  className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 font-medium text-gray-700 text-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
                  onClick={onToggleFilters}
                  type="button"
                >
                  <FilterIcon className="h-4 w-4" />
                  {t('common.filters.title', 'Filters')}
                </button>
              )}
              {createButton && (
                <Button
                  onClick={createButton.onClick}
                  className="flex items-center gap-2"
                >
                  <Plus className="h-4 w-4" />
                  {createButton.label}
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Active Filters - shown when filters are hidden */}
        {!showFilters && activeFilters && activeFilters.length > 0 && (
          <div className="mb-4">
            <ActiveFilters
              filters={activeFilters}
              onClearAll={onClearFilters}
            />
          </div>
        )}

        {/* Filters */}
        {showFilters && filtersContent && (
          <div className="mb-6 rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-medium text-gray-900">
                {t('common.filters.title', 'Filters')}
              </h3>
              {hasActiveFilters && onClearFilters && (
                <button
                  className="text-primary-600 text-sm hover:text-primary-700"
                  onClick={onClearFilters}
                  type="button"
                >
                  {t('common.filters.clearAll', 'Clear all')}
                </button>
              )}
            </div>
            {filtersContent}
          </div>
        )}

        {/* Results Count */}
        {resultsCount !== undefined && (
          <div className="mb-6 flex items-center justify-between">
            <p className="text-gray-600 text-sm">
              {resultsLabel || t('common.results', 'Showing {{count}} items', {
                count: resultsCount,
              })}
            </p>
          </div>
        )}

        {/* Before Content */}
        {beforeContent}

        {/* Error State */}
        {error && (
          <div className="mb-6 rounded-md border border-red-200 bg-red-50 p-3 text-red-800">
            {error}
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-primary-600 border-b-2" />
            <span className="ml-3 text-gray-600">
              {t('common.loading', 'Loading...')}
            </span>
          </div>
        )}

        {/* Main Content */}
        {!loading && (
          sidebar ? (
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              {/* Sidebar */}
              <div className="lg:col-span-1">
                {sidebar}
              </div>
              {/* Main Content */}
              <div className="lg:col-span-3">
                {children}
              </div>
            </div>
          ) : (
            children
          )
        )}

        {/* After Content */}
        {afterContent}
      </div>
    </div>
  );

  if (usePageLayout) {
    return (
      <PageLayout
        title={title}
        description={description}
      >
        {content}
      </PageLayout>
    );
  }

  return content;
};
