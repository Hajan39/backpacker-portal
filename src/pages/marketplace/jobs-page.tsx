import { MainPageLayout } from "@components/layouts/main-page-layout";
import { useAuth } from "@contexts/auth/auth-context";
import { JobCard } from "@jobs/job-card";
import { JobsService } from "@services/jobs/jobs-service";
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
import { lazy, Suspense, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@/components/common/empty-state";
import { FilterInput } from "@/components/common/filter-input";
import { FilterSelect } from "@/components/common/filter-select";
import {
  InfiniteScrollContainer,
  InfiniteScrollList,
} from "@/components/common/infinite-scroll-container";
import { useActiveFilters } from "@/hooks/use-active-filters";
import { useInfiniteQueryPagination } from "@/hooks/use-infinite-query";
import { canInteract } from "@/utils/auth-utils";
import {
  EMPLOYMENT_TYPES,
  JOB_CATEGORIES,
  JOB_DURATIONS,
} from "@/utils/constants";
import { JobsPageSEO } from "../../components/seo/seo-wrapper";
import type { JobFilters } from "../../types/jobs";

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

  // Honour a ?q= query param on load so shared search links and the
  // Schema.org SearchAction (sitelinks search box) land on real results.
  const initialQuery =
    typeof window === "undefined"
      ? ""
      : (new URLSearchParams(window.location.search).get("q")?.trim() ?? "");

  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [appliedQuery, setAppliedQuery] = useState(initialQuery);
  const [filters, setFilters] = useState<JobFilters>({});
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState<"list" | "map">("list");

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
      JobsService.getAllJobs({
        ...filters,
        title: appliedQuery || undefined,
        offset,
        limit,
      }),
    pageSize: 20,
    filters: { ...filters, title: appliedQuery },
  });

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
          label: t("common.search", "Search"),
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
          value: filters.category,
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
        placeholder="e.g. Prague"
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
        resultsCount={jobs.length}
        resultsLabel={t("jobs.results", "Showing {{count}} job offers", {
          count: jobs.length,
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
            <JobsMap
              className="mb-8"
              filters={{ ...filters, title: appliedQuery || undefined }}
            />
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
