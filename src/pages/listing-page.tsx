import { Filter as FilterIcon, Plus, Search } from "lucide-react";
import type * as React from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

/**
 * Generic listing page component with search, filters, and grid layout
 * Reusable across jobs, listings, travel plans, etc.
 */

export interface ListingPageProps<TItem> {
  // Data
  items: TItem[];
  loading?: boolean;
  error?: string | null;

  // Search & Filtering
  searchQuery: string;
  onSearchChange: (query: string) => void;
  showFilters: boolean;
  onToggleFilters: () => void;
  hasActiveFilters: boolean;
  onClearFilters: () => void;

  // UI Configuration
  title: string;
  description?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  createButton?: {
    label: string;
    onClick: () => void;
  };

  // Custom content
  renderFilters?: () => React.ReactNode;
  renderItem: (item: TItem, index: number) => React.ReactNode;
  renderEmpty?: () => React.ReactNode;

  // Grid configuration
  gridCols?: {
    default: number;
    sm?: number;
    md?: number;
    lg?: number;
    xl?: number;
  };
}

export function ListingPage<TItem>({
  items,
  loading = false,
  error,
  searchQuery,
  onSearchChange,
  showFilters,
  onToggleFilters,
  hasActiveFilters,
  onClearFilters,
  title,
  description,
  searchPlaceholder,
  emptyMessage,
  createButton,
  renderFilters,
  renderItem,
  renderEmpty,
  gridCols = { default: 1, sm: 2, lg: 3, xl: 4 },
}: ListingPageProps<TItem>) {
  const { t } = useTranslation();

  const gridClasses = [
    "grid",
    `grid-cols-${gridCols.default}`,
    gridCols.sm && `sm:grid-cols-${gridCols.sm}`,
    gridCols.md && `md:grid-cols-${gridCols.md}`,
    gridCols.lg && `lg:grid-cols-${gridCols.lg}`,
    gridCols.xl && `xl:grid-cols-${gridCols.xl}`,
    "gap-6",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="mb-4 font-bold text-4xl text-gray-900">{title}</h1>
          {description && (
            <p className="mx-auto max-w-2xl text-gray-600 text-lg">
              {description}
            </p>
          )}
        </div>

        {/* Search and Actions Bar */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          {/* Search Bar */}
          <div className="relative max-w-md flex-1">
            <Search className="-translate-y-1/2 absolute top-1/2 left-3 h-5 w-5 text-gray-400" />
            <input
              className="w-full rounded-lg border border-gray-300 py-2 pr-4 pl-10 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={
                searchPlaceholder || t("common.search.placeholder", "Search...")
              }
              type="text"
              value={searchQuery}
            />
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <button
              className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 font-medium text-gray-700 text-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
              onClick={onToggleFilters}
              type="button"
            >
              <FilterIcon className="h-4 w-4" />
              {t("common.filters", "Filters")}
            </button>
            {createButton && (
              <Button
                className="flex items-center gap-2"
                onClick={createButton.onClick}
              >
                <Plus className="h-4 w-4" />
                {createButton.label}
              </Button>
            )}
          </div>
        </div>

        {/* Filters */}
        {showFilters && (
          <div className="mb-6 rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-medium text-gray-900">
                {t("common.filters.title", "Filters")}
              </h3>
              {hasActiveFilters && (
                <button
                  className="text-primary-600 text-sm hover:text-primary-700"
                  onClick={onClearFilters}
                  type="button"
                >
                  {t("common.filters.clearAll", "Clear all")}
                </button>
              )}
            </div>
            {renderFilters && renderFilters()}
          </div>
        )}

        {/* Results Count */}
        <div className="mb-6 flex items-center justify-between">
          <p className="text-gray-600 text-sm">
            {t("common.results", "Showing {{count}} items", {
              count: items.length,
            })}
          </p>
        </div>

        {/* Error State */}
        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4">
            <p className="text-red-700">{error}</p>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-primary-600 border-b-2" />
            <span className="ml-3 text-gray-600">
              {t("common.loading", "Loading...")}
            </span>
          </div>
        )}

        {/* Items Grid */}
        {!loading && (
          <div className={gridClasses}>
            {items.length > 0 ? (
              items.map((item, index) => renderItem(item, index))
            ) : renderEmpty ? (
              renderEmpty()
            ) : (
              <div className="col-span-full py-12 text-center">
                <p className="text-gray-500">
                  {emptyMessage || t("common.noResults", "No items found")}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
