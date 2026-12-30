import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { List, Map as MapIcon, Plus, SlidersHorizontal, X } from "lucide-react";
import type React from "react";
import { Fragment, lazy, Suspense, useState } from "react";
import { useTranslation } from "react-i18next";
import { AdSlot } from "@/components/ads/ad-slot";
import { InfiniteScrollContainer } from "@/components/common/infinite-scroll-container";
import { LoadFailed } from "@/components/common/load-failed";
import { EmptyResults } from "@/components/jobs/empty-results";
import { JobAlertForm } from "@/components/jobs/job-alert-form";
import { JobCard } from "@/components/jobs/job-card";
import { JobCardSkeletons } from "@/components/jobs/job-card-skeleton";
import {
  DebouncedField,
  LocationFields,
  MoreFilters,
  PerkChips,
} from "@/components/jobs/job-filters";
import { categoryLabel } from "@/components/jobs/labels";
import { PromotedJobs } from "@/components/jobs/promoted-jobs";
import { SourceCredits } from "@/components/jobs/source-credits";
import { AreaLinks } from "@/components/layout/area-links";
import { JobsPageSEO } from "@/components/seo/seo-wrapper";
import { Segmented, SegmentedItem } from "@/components/ui/segmented";
import { Sheet } from "@/components/ui/sheet";
import { WatchButton } from "@/components/watches/watch-button";
import { useAuth } from "@/contexts/auth/auth-context";
import { useInfiniteQueryPagination } from "@/hooks/use-infinite-query";
import { useJobFacets } from "@/hooks/use-job-facets";
import { useJobSearch } from "@/hooks/use-job-search";
import { useTrackSearch } from "@/hooks/use-track-search";
import { JobsService } from "@/services/jobs/jobs-service";
import { watchFromJobSearch } from "@/services/watches/watch-criteria";
import { isFeatureEnabled } from "@/settings/features";
import { countryName } from "@/utils/job-format";
import { toJobFilters } from "@/utils/job-search";

const PAGE_SIZE = 20;
/** The email sign-up follows this many results. */
const ALERT_AFTER = 10;
/** So few that everybody passes it, and never above the first results. */
const AD_AFTER = 4;

const JobsMap = lazy(() =>
  import("@/components/jobs/jobs-map").then((m) => ({ default: m.JobsMap }))
);

const VIEWS = [
  { value: "list", Icon: List, key: "jobs.viewList", label: "List" },
  { value: "map", Icon: MapIcon, key: "jobs.viewMap", label: "Map" },
] as const;

type View = (typeof VIEWS)[number]["value"];

const JobsPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { currentUser } = useAuth();
  const { search, update } = useJobSearch();
  const facetsQuery = useJobFacets();
  const facets = facetsQuery.data;
  const [sheetOpen, setSheetOpen] = useState(false);
  const [view, setView] = useState<View>("list");
  const filters = toJobFilters(search);

  const {
    data: jobs,
    isLoading,
    isFetchingNextPage,
    isNextPageError,
    pages,
    hasNextPage,
    loadMore,
    isError,
    refetch,
  } = useInfiniteQueryPagination({
    queryKey: ["jobs-infinite"],
    queryFn: ({ offset, limit }) =>
      JobsService.getAllJobs({ ...filters, offset, limit }),
    pageSize: PAGE_SIZE,
    filters,
  });

  const { data: total } = useQuery({
    queryKey: ["jobs-count", filters],
    queryFn: () => JobsService.countJobs(filters),
    staleTime: 5 * 60 * 1000,
    placeholderData: keepPreviousData,
  });
  const count = total ?? (isLoading || isError ? undefined : jobs.length);
  useTrackSearch(
    "jobs",
    Object.values(filters).some(Boolean) ? JSON.stringify(filters) : null,
    isLoading ? undefined : total
  );
  const formattedCount = count?.toLocaleString(i18n.language);

  const clearAll = () =>
    update({
      q: undefined,
      category: undefined,
      location: undefined,
      country: undefined,
      perks: undefined,
      duration: undefined,
    });

  // Filters that are only visible inside the sheet on phones.
  const hidden = [
    search.country && {
      key: "country",
      label: countryName(search.country, i18n.language),
      remove: () => update({ country: undefined }),
    },
    search.location && {
      key: "location",
      label: search.location,
      remove: () => update({ location: undefined }),
    },
    search.category && {
      key: "category",
      label: categoryLabel(t, search.category),
      remove: () => update({ category: undefined }),
    },
    search.duration && {
      key: "duration",
      label: t(`jobs.durations.${search.duration}`, search.duration),
      remove: () => update({ duration: undefined }),
    },
  ].filter((item) => !!item);
  const hasFilters = Object.keys(search).length > 0;

  const fieldProps = { search, update, facets };
  const chipProps = { ...fieldProps, loading: facetsQuery.isLoading };
  const showResultsLabel =
    count === undefined
      ? t("jobs.browse.showResultsUnknown", "Show jobs")
      : t("jobs.browse.showResults", "Show {{count}} jobs", { count });

  return (
    <JobsPageSEO>
      <div className="bg-page-wash pt-4 pb-10 sm:pt-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-1 flex items-center justify-between gap-3 sm:mb-3">
            <h1 className="font-semibold text-2xl text-foreground tracking-tight sm:text-3xl">
              {t("jobs.browse.title", "Jobs for travellers")}
            </h1>
            {currentUser && (
              <Link
                className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-border bg-card font-medium text-foreground text-sm shadow-xs hover:border-input hover:bg-muted sm:px-3"
                to="/me/jobs/create"
              >
                <Plus aria-hidden="true" className="size-4" />
                <span className="sr-only sm:not-sr-only">
                  {t("jobs.createNew", "Add offer")}
                </span>
              </Link>
            )}
          </div>

          <AreaLinks area="jobs" />

          <div className="flex gap-2">
            <div className="min-w-0 flex-1">
              <DebouncedField
                hideLabel
                label={t("jobs.browse.keyword", "Search jobs")}
                onCommit={(q) => update({ q })}
                placeholder={t(
                  "jobs.browse.keywordPlaceholder",
                  "Job, company or place"
                )}
                search
                value={search.q ?? ""}
              />
            </div>
            <button
              aria-haspopup="dialog"
              className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg border border-border bg-card px-3 font-medium text-foreground text-sm shadow-xs md:hidden"
              onClick={() => setSheetOpen(true)}
              type="button"
            >
              <SlidersHorizontal aria-hidden="true" className="size-4" />
              {t("common.filters.title", "Filters")}
              {hidden.length > 0 && (
                <span className="inline-flex size-5 items-center justify-center rounded-full bg-primary text-white text-xs">
                  {hidden.length}
                </span>
              )}
            </button>
          </div>

          <div className="mt-3 hidden grid-cols-3 gap-3 md:grid">
            <LocationFields {...fieldProps} />
          </div>

          <div className="mt-2 md:hidden">
            <PerkChips {...chipProps} scroll />
          </div>
          <div className="mt-3 hidden md:block">
            <PerkChips {...chipProps} />
            <MoreFilters {...fieldProps} />
          </div>

          {hidden.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-2 md:hidden">
              {hidden.map((item) => (
                <li key={item.key}>
                  <button
                    aria-label={t(
                      "common.filters.removeFilter",
                      "Remove {{label}} filter",
                      { label: item.label }
                    )}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-muted-strong/70 px-3 font-medium text-foreground text-sm"
                    onClick={item.remove}
                    type="button"
                  >
                    {item.label}
                    <X aria-hidden="true" className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-2 mb-3 flex min-h-11 items-center justify-between gap-3">
            <div aria-live="polite" className="text-muted-foreground text-sm">
              {count !== undefined && (
                <>
                  <h2 className="inline font-semibold text-foreground">
                    {t("jobs.resultsTotal", "{{formattedCount}} job offers", {
                      count,
                      formattedCount: formattedCount ?? "",
                    })}
                  </h2>
                  <span className="hidden sm:inline">
                    {" · "}
                    {t("jobs.browse.newest", "newest first")}
                  </span>
                </>
              )}
              {hasFilters && (
                <button
                  className="ml-2 min-h-11 font-medium text-primary underline underline-offset-2"
                  onClick={clearAll}
                  type="button"
                >
                  {t("common.filters.clearAll", "Clear all")}
                </button>
              )}
            </div>
            <Segmented className="shrink-0">
              {VIEWS.map(({ value, Icon, key, label }) => (
                <SegmentedItem
                  aria-pressed={view === value}
                  key={value}
                  onClick={() => setView(value)}
                >
                  <Icon aria-hidden="true" className="size-4" />
                  {t(key, label)}
                </SegmentedItem>
              ))}
            </Segmented>
          </div>

          {isFeatureEnabled("watches") && (
            <WatchButton criteria={watchFromJobSearch(search)} />
          )}

          {view === "list" && <PromotedJobs filters={filters} />}

          {view === "list" && <SourceCredits jobs={jobs} />}

          {view === "map" && (
            <Suspense
              fallback={
                <div className="h-[480px] animate-pulse rounded-xl bg-muted-strong" />
              }
            >
              <JobsMap className="mb-8" filters={filters} />
            </Suspense>
          )}

          {view === "list" && isError && (
            <LoadFailed
              onRetry={() => void refetch()}
              text={t("jobs.browse.loadError")}
            />
          )}

          {view === "list" && !isError && isLoading && (
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              <JobCardSkeletons />
            </div>
          )}

          {view === "list" && !(isError || isLoading) && jobs.length === 0 && (
            <EmptyResults onClear={clearAll} search={search} update={update} />
          )}

          {view === "list" && !isError && jobs.length > 0 && (
            <InfiniteScrollContainer
              endMessage={
                <p className="text-muted-foreground text-sm">
                  {t("jobs.endOfList", "You've seen all available jobs")}
                </p>
              }
              hasMore={hasNextPage}
              isFetchingNextPage={isFetchingNextPage}
              isNextPageError={isNextPageError}
              onLoadMore={loadMore}
              pages={pages}
            >
              <div className="grid grid-flow-row-dense grid-cols-1 gap-3 lg:grid-cols-2">
                {jobs.map((job, index) => (
                  <Fragment key={job.id}>
                    <JobCard job={job} />
                    {index === Math.min(AD_AFTER, jobs.length) - 1 && (
                      <div className="empty:hidden lg:col-span-full">
                        <AdSlot
                          category={search.category}
                          country={search.country}
                          place="jobs"
                        />
                      </div>
                    )}
                    {index === Math.min(ALERT_AFTER, jobs.length) - 1 && (
                      <div className="lg:col-span-full">
                        <JobAlertForm search={search} />
                      </div>
                    )}
                  </Fragment>
                ))}
              </div>
            </InfiniteScrollContainer>
          )}
        </div>
      </div>

      <Sheet
        footer={
          <div className="flex gap-2">
            {hasFilters && (
              <button
                className="min-h-12 rounded-xl border border-input px-4 font-medium text-foreground text-sm"
                onClick={clearAll}
                type="button"
              >
                {t("common.filters.clearAll", "Clear all")}
              </button>
            )}
            <button
              className="min-h-12 flex-1 rounded-xl bg-primary px-4 font-semibold text-white"
              onClick={() => setSheetOpen(false)}
              type="button"
            >
              {showResultsLabel}
            </button>
          </div>
        }
        onOpenChange={setSheetOpen}
        open={sheetOpen}
        side="bottom"
        title={t("common.filters.title", "Filters")}
      >
        <div className="space-y-4">
          <LocationFields {...fieldProps} />
          <div>
            <p className="mb-1 font-medium text-foreground text-sm">
              {t("jobs.browse.perks", "Perks")}
            </p>
            <PerkChips {...chipProps} />
          </div>
          <MoreFilters {...fieldProps} />
        </div>
      </Sheet>
    </JobsPageSEO>
  );
};

export default JobsPage;
