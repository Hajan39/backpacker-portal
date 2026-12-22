import type { LucideIcon } from "lucide-react";
import { Filter as FilterIcon, Plus } from "lucide-react";
import type * as React from "react";
import { useTranslation } from "react-i18next";
import {
  type ActiveFilter,
  ActiveFilters,
} from "@/components/common/active-filters";
import { DarkHeroSection } from "@/components/common/dark-hero-section";
import { PageLayout } from "@/components/common/page-layout";
import { SearchBar } from "@/components/common/search-bar";
import { Button } from "@/components/ui/button";

/**
 * Unified layout component for main pages (marketplace, listings, community)
 * Provides consistent header, search, filters, and content structure
 */

export type MainPageLayoutProps = {
  // Page configuration
  title: string;
  description?: string;
  usePageLayout?: boolean; // Whether to use PageLayout wrapper
  className?: string;

  // Hero mode (optional dark gradient header)
  useHeroMode?: boolean;
  heroBadge?: string;
  heroAnimatedIcons?: Array<{
    Icon: LucideIcon;
    position: string;
    animationClass?: string;
  }>;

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
};

export const MainPageLayout: React.FC<MainPageLayoutProps> = ({
  title,
  description,
  usePageLayout = true,
  className = "",
  useHeroMode = false,
  heroBadge,
  heroAnimatedIcons,
  createButton,
  searchQuery = "",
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
    <div className={useHeroMode ? "bg-page-wash" : undefined}>
      {/* Hero header - when useHeroMode is enabled */}
      {useHeroMode && (
        <DarkHeroSection
          animatedIcons={heroAnimatedIcons}
          badge={heroBadge}
          compact
          description={description}
          title={title}
        />
      )}

      <div
        className={
          usePageLayout
            ? `py-8 ${className}`
            : `min-h-screen py-6 ${useHeroMode ? "" : "bg-page-wash"} ${className}`
        }
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Standard Header - only show if not using PageLayout wrapper and not using hero mode */}
          {!(usePageLayout || useHeroMode) && (
            <div className="mb-8 flex items-center justify-between">
              <div>
                <h1 className="mb-2 font-bold text-3xl text-gray-900">
                  {title}
                </h1>
                {description && <p className="text-gray-600">{description}</p>}
              </div>
              <div className="flex items-center gap-3">
                {headerExtra}
                {createButton && (
                  <Button
                    className="flex items-center gap-2"
                    onClick={createButton.onClick}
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
                    className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 font-medium text-slate-700 text-sm shadow-sm transition hover:border-slate-300 hover:shadow focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
                    onClick={onToggleFilters}
                    type="button"
                  >
                    <FilterIcon className="h-4 w-4" />
                    {t("common.filters.title", "Filters")}
                  </button>
                )}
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
            <div className="mb-6 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-medium text-gray-900">
                  {t("common.filters.title", "Filters")}
                </h3>
                {hasActiveFilters && onClearFilters && (
                  <button
                    className="text-primary-600 text-sm hover:text-primary-700"
                    onClick={onClearFilters}
                    type="button"
                  >
                    {t("common.filters.clearAll", "Clear all")}
                  </button>
                )}
              </div>
              {filtersContent}
            </div>
          )}

          {/* Results Count */}
          {resultsCount !== undefined && !loading && (
            <div className="mb-6 flex items-center justify-between">
              <p className="text-gray-600 text-sm">
                {resultsLabel ||
                  t("common.results", "Showing {{count}} items", {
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
                {t("common.loading", "Loading...")}
              </span>
            </div>
          )}

          {/* Main Content */}
          {!loading &&
            (sidebar ? (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
                {/* Sidebar */}
                <div className="lg:col-span-1">{sidebar}</div>
                {/* Main Content */}
                <div className="lg:col-span-3">{children}</div>
              </div>
            ) : (
              children
            ))}

          {/* After Content */}
          {afterContent}
        </div>
      </div>
    </div>
  );

  if (usePageLayout) {
    return (
      <PageLayout description={description} title={title}>
        {content}
      </PageLayout>
    );
  }

  return content;
};
