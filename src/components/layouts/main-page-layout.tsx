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
  /** Rendered at the right end of the results row (e.g. a view switch). */
  resultsAside?: React.ReactNode;
  loading?: boolean;
  error?: string | null;
  sidebar?: React.ReactNode; // Optional sidebar content
  children: React.ReactNode;

  // Additional content
  headerExtra?: React.ReactNode;
  /** Above the search, for example links to related pages. */
  beforeSearch?: React.ReactNode;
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
  resultsAside,
  loading = false,
  error,
  children,
  headerExtra,
  beforeSearch,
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
            : `min-h-screen py-2 sm:py-6 ${useHeroMode ? "" : "bg-page-wash"} ${className}`
        }
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Standard Header - only show if not using PageLayout wrapper and not using hero mode */}
          {!(usePageLayout || useHeroMode) && (
            <div className="mb-8 flex items-center justify-between">
              <div>
                <h1 className="mb-2 font-bold text-3xl text-foreground">
                  {title}
                </h1>
                {description && (
                  <p className="text-muted-foreground">{description}</p>
                )}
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

          {beforeSearch}

          {/* Search and Actions Bar */}
          {(onSearchChange || onToggleFilters || createButton) && (
            <div className="mb-3 flex items-center gap-2 sm:mb-6 sm:flex-wrap sm:gap-3">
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
              {onToggleFilters && (
                <button
                  aria-expanded={showFilters}
                  className="flex size-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-border bg-card font-medium text-foreground text-sm shadow-sm transition hover:border-input focus:outline-none focus:ring-2 focus:ring-ring sm:ml-auto sm:w-auto sm:px-4"
                  onClick={onToggleFilters}
                  type="button"
                >
                  <FilterIcon className="h-4 w-4" />
                  <span className="sr-only sm:not-sr-only">
                    {t("common.filters.title", "Filters")}
                  </span>
                </button>
              )}
              {createButton && (
                <Button
                  className="flex h-11 shrink-0 items-center gap-2 rounded-xl max-sm:w-11 max-sm:px-0"
                  onClick={createButton.onClick}
                >
                  <Plus aria-hidden="true" className="h-4 w-4 max-sm:size-5" />
                  <span className="sr-only sm:not-sr-only">
                    {createButton.label}
                  </span>
                </Button>
              )}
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
            <div className="mb-6 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5 max-sm:[&_input:not([type=checkbox],[type=radio])]:min-h-11 max-sm:[&_input:not([type=checkbox],[type=radio])]:w-full max-sm:[&_input]:text-base max-sm:[&_select]:min-h-11 max-sm:[&_select]:w-full max-sm:[&_select]:text-base">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-sans font-semibold text-foreground">
                  {t("common.filters.title", "Filters")}
                </h3>
                {hasActiveFilters && onClearFilters && (
                  <button
                    className="-my-2 min-h-11 px-2 text-primary text-sm hover:text-primary"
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
            <div className="mb-2 flex min-h-11 items-center justify-between gap-3 sm:mb-4">
              <p className="text-muted-foreground text-sm">
                {resultsLabel ||
                  t("common.results", "Showing {{count}} items", {
                    count: resultsCount,
                  })}
              </p>
              {resultsAside}
            </div>
          )}

          {/* Before Content */}
          {beforeContent}

          {/* Error State */}
          {error && (
            <div className="mb-6 rounded-md border border-danger-line bg-danger-soft p-3 text-danger">
              {error}
            </div>
          )}

          {/* Loading State */}
          {loading && (
            <div className="flex items-center justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-primary border-b-2" />
              <span className="ml-3 text-muted-foreground">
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
