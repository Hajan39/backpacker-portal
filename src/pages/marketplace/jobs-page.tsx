import { MainPageLayout } from "@components/layouts/main-page-layout";
import { useAuth } from "@contexts/auth/auth-context";
import { JobCard } from "@jobs/job-card";
import { JobsService } from "@services/jobs/jobs-service";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
  Briefcase,
  DollarSign,
  List,
  Map as MapIcon,
  MapPin,
  Users,
} from "lucide-react";
import type React from "react";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@/components/common/empty-state";
import { FilterInput } from "@/components/common/filter-input";
import { FilterSelect } from "@/components/common/filter-select";
import {
  InfiniteScrollContainer,
  InfiniteScrollList,
} from "@/components/common/infinite-scroll-container";
import { useActiveFilters } from "@/hooks/use-active-filters";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useInfiniteQueryPagination } from "@/hooks/use-infinite-query";
import { canInteract } from "@/utils/auth-utils";
import {
  EMPLOYMENT_TYPES,
  JOB_CATEGORIES,
  JOB_DURATIONS,
} from "@/utils/constants";
import { JobsPageSEO } from "../../components/seo/seo-wrapper";
import type { JobFilters } from "../../types/jobs";

const SEARCH_DEBOUNCE_MS = 400;

const JobsMap = lazy(() =>
  import("@/components/jobs/jobs-map").then((m) => ({ default: m.JobsMap }))
);

/**
 * Jobs Page with Infinite Scroll using TanStack Query
 *
 * This is an example implementation showing how to use:
 * - useInfiniteQueryPagination hook
 * - InfiniteScrollContainer component
 * - TanStack Query for server state management
 */
const JobOffersPageInfinite: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  // Search and the main filters live in the URL (?q=&category=&location=) so
  // results can be shared, bookmarked and survive the back button. `q` is also
  // the target of the Schema.org SearchAction.
  const initialParams = useMemo(
    () =>
      new URLSearchParams(
        typeof window === "undefined" ? "" : window.location.search
      ),
    []
  );
  const initialQuery = initialParams.get("q")?.trim() ?? "";

  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [appliedQuery, setAppliedQuery] = useState(initialQuery);
  const [filters, setFilters] = useState<JobFilters>(() => ({
    category: initialParams.get("category") || undefined,
    location: initialParams.get("location") || undefined,
  }));
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState<"list" | "map">("list");

  // Search as you type: apply the query shortly after typing stops instead of
  // waiting for Enter. Typing in the location filter is debounced the same way
  // so it doesn't fire one request per keystroke.
  const debouncedSearch = useDebouncedValue(searchQuery, SEARCH_DEBOUNCE_MS);
  useEffect(() => {
    setAppliedQuery(debouncedSearch.trim());
  }, [debouncedSearch]);

  const debouncedLocation = useDebouncedValue(
    filters.location,
    SEARCH_DEBOUNCE_MS
  );
  const queryFilters = useMemo<JobFilters>(
    () => ({
      ...filters,
      location: debouncedLocation || undefined,
      title: appliedQuery || undefined,
    }),
    [filters, debouncedLocation, appliedQuery]
  );

  useEffect(() => {
    const params = new URLSearchParams();
    if (appliedQuery) {
      params.set("q", appliedQuery);
    }
    if (filters.category) {
      params.set("category", filters.category);
    }
    if (debouncedLocation) {
      params.set("location", debouncedLocation);
    }
    const search = params.toString();
    const next = `${window.location.pathname}${search ? `?${search}` : ""}`;
    if (next !== `${window.location.pathname}${window.location.search}`) {
      window.history.replaceState(window.history.state, "", next);
    }
  }, [appliedQuery, filters.category, debouncedLocation]);

  // Check if user can interact with jobs
  const canInteractWithJobs = canInteract(currentUser);

  // Use infinite query pagination hook
  const {
    data: jobs,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    loadMore,
    isError,
    error,
  } = useInfiniteQueryPagination({
    queryKey: ["jobs-infinite"],
    queryFn: ({ offset, limit }) =>
      JobsService.getAllJobs({ ...queryFilters, offset, limit }),
    pageSize: 20,
    filters: queryFilters,
  });

  // Total number of matches, so the label says "3,412 job offers" rather than
  // the size of the page that happens to be loaded.
  const { data: totalCount } = useQuery({
    queryKey: ["jobs-count", queryFilters],
    queryFn: () => JobsService.countJobs(queryFilters),
    staleTime: 5 * 60 * 1000,
  });
  const resultsCount = totalCount ?? jobs.length;

  const handleSearch = () => {
    const trimmedQuery = searchQuery.trim();
    setAppliedQuery(trimmedQuery);
  };

  const handleCreateJob = () => {
    if (!canInteractWithJobs) {
      navigate({ to: "/" });
      return;
    }
    navigate({ to: "/me/jobs/create" });
  };

  const hasActiveFilters =
    Object.values(filters).some(Boolean) || searchQuery.trim();

  const clearFilters = () => {
    setFilters({});
    setSearchQuery("");
    setAppliedQuery("");
  };

  const durationLabels: Record<string, string> = useMemo(
    () =>
      Object.fromEntries(
        JOB_DURATIONS.map((d) => [
          d.value,
          t(`jobs.durations.${d.value}`, d.label),
        ])
      ),
    [t]
  );

  const employmentTypeLabels: Record<string, string> = useMemo(
    () =>
      Object.fromEntries(
        EMPLOYMENT_TYPES.map((e) => [
          e.value,
          t(`jobs.employmentTypes.${e.value}`, e.label),
        ])
      ),
    [t]
  );

  // Create active filters array for display
  const activeFilters = useActiveFilters(
    useMemo(
      () => [
        {
          label: t("common.search.label", "Search"),
          value: appliedQuery,
          onRemove: () => {
            setSearchQuery("");
            setAppliedQuery("");
          },
        },
        {
          label: t("jobs.filters.location", "Location"),
          value: filters.location,
          onRemove: () =>
            setFilters((prev) => {
              const { location: _location, ...rest } = prev;
              return rest;
            }),
        },
        {
          label: t("jobs.filters.category", "Category"),
          value: filters.category
            ? t(`jobs.categories.${filters.category}`, filters.category)
            : undefined,
          onRemove: () =>
            setFilters((prev) => {
              const { category: _category, ...rest } = prev;
              return rest;
            }),
        },
        {
          label: t("jobs.filters.duration", "Duration"),
          value: filters.duration
            ? (durationLabels[filters.duration] ?? filters.duration)
            : undefined,
          onRemove: () =>
            setFilters((prev) => {
              const { duration: _duration, ...rest } = prev;
              return rest;
            }),
        },
        {
          label: t("jobs.filters.employmentType", "Employment type"),
          value: filters.employment_type
            ? (employmentTypeLabels[filters.employment_type] ??
              filters.employment_type)
            : undefined,
          onRemove: () =>
            setFilters((prev) => {
              const { employment_type: _employmentType, ...rest } = prev;
              return rest;
            }),
        },
      ],
      [filters, appliedQuery, t, durationLabels, employmentTypeLabels]
    )
  );

  // Filter content for MainPageLayout
  const filtersContent = (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      <FilterInput
        id="location-filter"
        label={t("jobs.filters.location", "Location")}
        onChange={(value) =>
          setFilters((prev) => ({
            ...prev,
            location: value,
          }))
        }
        placeholder={t("jobs.filters.locationPlaceholder", "e.g. Sydney")}
        value={filters.location || ""}
      />

      <FilterSelect
        id="category-filter"
        label={t("jobs.filters.category", "Category")}
        onChange={(value) =>
          setFilters((prev) => ({
            ...prev,
            category: value,
          }))
        }
        options={JOB_CATEGORIES.map((c) => ({
          value: c.value,
          label: t(`jobs.categories.${c.value}`, c.label),
        }))}
        value={filters.category || ""}
      />

      <FilterSelect
        id="duration-filter"
        label={t("jobs.filters.duration", "Duration")}
        onChange={(value) =>
          setFilters((prev) => ({
            ...prev,
            duration: value,
          }))
        }
        options={JOB_DURATIONS.map((d) => ({
          value: d.value,
          label: t(`jobs.durations.${d.value}`, d.label),
        }))}
        value={filters.duration || ""}
      />

      <FilterSelect
        id="employment-type-filter"
        label={t("jobs.filters.employmentType", "Employment type")}
        onChange={(value) =>
          setFilters((prev) => ({
            ...prev,
            employment_type: value,
          }))
        }
        options={EMPLOYMENT_TYPES.map((e) => ({
          value: e.value,
          label: t(`jobs.employmentTypes.${e.value}`, e.label),
        }))}
        value={filters.employment_type || ""}
      />
    </div>
  );

  const createButton = currentUser
    ? {
        label: t("jobs.createNew", "Add offer"),
        onClick: handleCreateJob,
      }
    : undefined;

  return (
    <JobsPageSEO>
      <MainPageLayout
        activeFilters={activeFilters}
        createButton={createButton}
        description={t(
          "marketplace.jobs.description",
          "Find work while traveling or find workers"
        )}
        error={
          isError
            ? (error as Error)?.message ||
              t("common.error", "Something went wrong")
            : undefined
        }
        filtersContent={filtersContent}
        hasActiveFilters={Boolean(hasActiveFilters)}
        heroAnimatedIcons={[
          {
            Icon: Briefcase,
            position: "top-10 left-10 md:left-20",
            animationClass: "animate-float-slow",
          },
          {
            Icon: DollarSign,
            position: "bottom-10 right-10 md:right-20",
            animationClass: "animate-float-delayed",
          },
          {
            Icon: MapPin,
            position: "top-20 right-10 md:right-32",
            animationClass: "animate-float",
          },
          {
            Icon: Users,
            position: "bottom-20 left-10 md:left-32",
            animationClass: "animate-float-slow",
          },
        ]}
        loading={isLoading}
        onClearFilters={clearFilters}
        onSearchChange={(value: string) => setSearchQuery(value)}
        onSearchKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) =>
          e.key === "Enter" && handleSearch()
        }
        onToggleFilters={() => setShowFilters(!showFilters)}
        resultsCount={resultsCount}
        resultsLabel={t("jobs.resultsTotal", "{{formattedCount}} job offers", {
          count: resultsCount,
          formattedCount: resultsCount.toLocaleString(),
        })}
        searchPlaceholder={t("jobs.search.placeholder", "Search jobs...")}
        searchQuery={searchQuery}
        showFilters={showFilters}
        title={t("jobs.title", "Job offers")}
        useHeroMode={true}
        usePageLayout={false}
      >
        {/* List / Map toggle */}
        <div className="mb-4 flex justify-end">
          <div className="inline-flex overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
            <button
              className={`flex items-center gap-1.5 px-3 py-2.5 font-medium text-sm transition-colors ${
                viewMode === "list"
                  ? "bg-primary-600 text-white"
                  : "text-gray-600 hover:bg-gray-50"
              }`}
              onClick={() => setViewMode("list")}
              type="button"
            >
              <List className="h-4 w-4" />
              {t("jobs.viewList", "List")}
            </button>
            <button
              className={`flex items-center gap-1.5 border-gray-200 border-l px-3 py-1.5 font-medium text-sm transition-colors ${
                viewMode === "map"
                  ? "bg-primary-600 text-white"
                  : "text-gray-600 hover:bg-gray-50"
              }`}
              onClick={() => setViewMode("map")}
              type="button"
            >
              <MapIcon className="h-4 w-4" />
              {t("jobs.viewMap", "Map")}
            </button>
          </div>
        </div>

        {viewMode === "map" ? (
          <Suspense
            fallback={
              <div
                className="flex items-center justify-center rounded-xl bg-gray-100"
                style={{ minHeight: 480 }}
              >
                <p className="text-gray-500">Loading map…</p>
              </div>
            }
          >
            <JobsMap className="mb-8" filters={queryFilters} />
          </Suspense>
        ) : (
          <InfiniteScrollContainer
            endMessage={
              <div className="text-center text-gray-500 text-sm">
                {t("jobs.endOfList", "You've seen all available jobs")}
              </div>
            }
            hasMore={hasNextPage}
            isFetchingNextPage={isFetchingNextPage}
            isLoading={isLoading}
            onLoadMore={loadMore}
          >
            {jobs.length > 0 ? (
              <InfiniteScrollList>
                {jobs.map((job) => (
                  <JobCard job={job} key={job.id} />
                ))}
              </InfiniteScrollList>
            ) : (
              <EmptyState
                action={
                  currentUser
                    ? {
                        label: t(
                          "jobs.createFirst",
                          "Create the first job offer"
                        ),
                        onClick: handleCreateJob,
                      }
                    : undefined
                }
                description={t(
                  "jobs.noResults.description",
                  "Try adjusting your filters or check back later"
                )}
                icon={Briefcase}
                title={t("jobs.noResults.title", "No job offers found")}
              />
            )}
          </InfiniteScrollContainer>
        )}
      </MainPageLayout>
    </JobsPageSEO>
  );
};

export default JobOffersPageInfinite;
