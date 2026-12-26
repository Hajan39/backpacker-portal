import { useAuth } from "@contexts/auth/auth-context";
import { TravelService } from "@services/travel/travel-service";
import { useQuery } from "@tanstack/react-query";
import { Outlet, useNavigate } from "@tanstack/react-router";
import { Calendar, Compass, Globe, Map as MapIcon, MapPin } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ActiveFilter } from "@/components/common/active-filters";
import { EmptyState } from "@/components/common/empty-state";
import { FilterSelect } from "@/components/common/filter-select";
import {
  InfiniteScrollContainer,
  InfiniteScrollGrid,
} from "@/components/common/infinite-scroll-container";
import { ListFilterInput } from "@/components/common/list-filter-input";
import { ResultsGrid } from "@/components/common/results-grid";
import { AreaLinks } from "@/components/layout/area-links";
import { MainPageLayout } from "@/components/layouts/main-page-layout";
import { TravelPageSEO } from "@/components/seo/seo-wrapper";
import { NextSteps } from "@/components/start/next-steps";
import { TravelPlanCard } from "@/components/travel/travel-plan-card";
import { useInfiniteQueryPagination } from "@/hooks/use-infinite-query";
import { useTrackSearch } from "@/hooks/use-track-search";
import type { TravelPlan } from "@/types/travel";
import { formatDate } from "@/utils/format-date";

/** With so few plans the page also says how to start one. */
const FEW = 6;

type TravelFilters = {
  destinations?: string[];
  start_date?: string;
  end_date?: string;
  visibility?: "PRIVATE" | "PUBLIC";
};

const TravelPage: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [shared, setShared] = useState<TravelPlan[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState<TravelFilters>({});
  const [showFilters, setShowFilters] = useState(false);

  // Public plans are shown to everyone
  const {
    data: publicPlans,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    loadMore,
    isError,
  } = useInfiniteQueryPagination({
    queryKey: ["travel-plans", "public"],
    queryFn: ({ offset, limit }) =>
      TravelService.getPublicPlans({ offset, limit }),
    pageSize: 12,
  });

  // The signed-in user's own plans get their own section
  const {
    data: myPlans = [],
    isLoading: myPlansLoading,
    isError: isMyPlansError,
  } = useQuery<TravelPlan[], Error>({
    queryKey: ["my-travel-plans", currentUser?.id],
    queryFn: () => TravelService.getMyPlans(currentUser),
    enabled: !!currentUser,
  });

  // Load shared plans separately (for authenticated users only)
  useEffect(() => {
    const loadShared = async () => {
      if (currentUser) {
        try {
          const sharedWithMe = await TravelService.getSharedWithMe(currentUser);
          setShared(sharedWithMe);
        } catch (error) {
          console.error("Error loading shared plans:", error);
          setShared([]);
        }
      } else {
        setShared([]);
      }
    };
    void loadShared();
  }, [currentUser]);

  // Filter plans based on search and filters
  const matchesFilters = useCallback(
    (plan: TravelPlan) => {
      // Search filter
      if (searchQuery.trim()) {
        const searchLower = searchQuery.toLowerCase();
        const matchesSearch =
          plan.title.toLowerCase().includes(searchLower) ||
          plan.destinations?.some((dest) =>
            dest.toLowerCase().includes(searchLower)
          ) ||
          plan.notes?.toLowerCase().includes(searchLower);
        if (!matchesSearch) {
          return false;
        }
      }

      // Destinations filter
      if (filters.destinations && filters.destinations.length > 0) {
        const hasMatchingDestination = filters.destinations.some((filterDest) =>
          plan.destinations?.some((planDest) =>
            planDest.toLowerCase().includes(filterDest.toLowerCase())
          )
        );
        if (!hasMatchingDestination) {
          return false;
        }
      }

      // Start date filter
      if (
        filters.start_date &&
        plan.start_date &&
        plan.start_date < filters.start_date
      ) {
        return false;
      }

      // End date filter
      if (
        filters.end_date &&
        plan.end_date &&
        plan.end_date > filters.end_date
      ) {
        return false;
      }

      // Visibility filter
      if (filters.visibility && plan.visibility !== filters.visibility) {
        return false;
      }

      return true;
    },
    [searchQuery, filters]
  );

  const myFilteredPlans = useMemo(
    () => myPlans.filter(matchesFilters),
    [myPlans, matchesFilters]
  );
  // Own public plans are already listed in "My plans"
  const publicFilteredPlans = useMemo(
    () =>
      publicPlans.filter(
        (plan) => plan.owner_id !== currentUser?.id && matchesFilters(plan)
      ),
    [publicPlans, currentUser, matchesFilters]
  );
  const resultsCount = myFilteredPlans.length + publicFilteredPlans.length;

  const clearFilters = () => {
    setSearchQuery("");
    setFilters({});
  };

  const hasActiveFilters = useMemo(
    () =>
      searchQuery.trim() ||
      Object.values(filters).some((value) => {
        if (value === undefined || value === null || value === "") {
          return false;
        }
        if (Array.isArray(value) && value.length === 0) {
          return false;
        }
        return true;
      }),
    [filters, searchQuery]
  );

  useTrackSearch(
    "trips",
    hasActiveFilters ? JSON.stringify([searchQuery, filters]) : null,
    isLoading ? undefined : resultsCount
  );
  const isNearlyEmpty =
    !(hasActiveFilters || isError || hasNextPage) && resultsCount < FEW;

  // Create active filters array for display
  const activeFilters = useMemo<ActiveFilter[]>(() => {
    const result: ActiveFilter[] = [];

    if (searchQuery.trim()) {
      result.push({
        label: t("common.search.label", "Search"),
        value: searchQuery,
        onRemove: () => setSearchQuery(""),
      });
    }

    if (filters.destinations && filters.destinations.length > 0) {
      result.push({
        label: t("travel.filters.destinations", "Destinations"),
        value: filters.destinations.join(", "),
        onRemove: () =>
          setFilters((prev) => {
            const { destinations: _omittedDestinations, ...rest } = prev;
            return rest;
          }),
      });
    }

    if (filters.start_date) {
      result.push({
        label: t("travel.filters.startDate", "Start Date"),
        value: formatDate(filters.start_date),
        onRemove: () =>
          setFilters((prev) => {
            const { start_date: _omittedStartDate, ...rest } = prev;
            return rest;
          }),
      });
    }

    if (filters.end_date) {
      result.push({
        label: t("travel.filters.endDate", "End Date"),
        value: formatDate(filters.end_date),
        onRemove: () =>
          setFilters((prev) => {
            const { end_date: _omittedEndDate, ...rest } = prev;
            return rest;
          }),
      });
    }

    if (filters.visibility) {
      result.push({
        label: t("travel.filters.visibility", "Visibility"),
        value:
          filters.visibility === "PUBLIC"
            ? t("travel.visibility.public", "Public")
            : t("travel.visibility.private", "Private"),
        onRemove: () =>
          setFilters((prev) => {
            const { visibility: _omittedVisibility, ...rest } = prev;
            return rest;
          }),
      });
    }

    return result;
  }, [filters, searchQuery, t]);

  const createButton = currentUser
    ? {
        label: t("travel.createNew", "Create Plan"),
        onClick: () => {
          navigate({ to: "/me/travel/create" });
        },
      }
    : undefined;

  const filtersContent = (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
      <ListFilterInput
        id="destinations-filter"
        label={t("travel.filters.destinations", "Destinations")}
        onChange={(destinations) =>
          setFilters((prev) => ({ ...prev, destinations }))
        }
        placeholder={t(
          "travel.filters.destinationsPlaceholder",
          "e.g. Prague, Vienna"
        )}
        values={filters.destinations ?? []}
      />

      <div>
        <label
          className="mb-2 block font-medium text-foreground text-sm"
          htmlFor="start-date-filter"
        >
          {t("travel.filters.startDate", "Start Date")}
        </label>
        <input
          className="w-full rounded-md border border-input px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-ring"
          id="start-date-filter"
          onChange={(e) =>
            setFilters((prev) => ({
              ...prev,
              start_date: e.target.value || undefined,
            }))
          }
          type="date"
          value={filters.start_date || ""}
        />
      </div>

      <div>
        <label
          className="mb-2 block font-medium text-foreground text-sm"
          htmlFor="end-date-filter"
        >
          {t("travel.filters.endDate", "End Date")}
        </label>
        <input
          className="w-full rounded-md border border-input px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-ring"
          id="end-date-filter"
          onChange={(e) =>
            setFilters((prev) => ({
              ...prev,
              end_date: e.target.value || undefined,
            }))
          }
          type="date"
          value={filters.end_date || ""}
        />
      </div>

      <FilterSelect
        id="visibility-filter"
        label={t("travel.filters.visibility", "Visibility")}
        onChange={(value) =>
          setFilters((prev) => ({
            ...prev,
            visibility: (value as "PRIVATE" | "PUBLIC") || undefined,
          }))
        }
        options={[
          {
            value: "PUBLIC",
            label: t("travel.visibility.public", "Public"),
          },
          {
            value: "PRIVATE",
            label: t("travel.visibility.private", "Private"),
          },
        ]}
        value={filters.visibility || ""}
      />
    </div>
  );

  return (
    <TravelPageSEO>
      <MainPageLayout
        activeFilters={activeFilters}
        beforeSearch={<AreaLinks area="trips" />}
        createButton={createButton}
        description={t(
          "travel.description",
          "Trip plans that members made public"
        )}
        error={
          isError || isMyPlansError
            ? t("common.error", "Something went wrong")
            : undefined
        }
        filtersContent={filtersContent}
        hasActiveFilters={Boolean(hasActiveFilters)}
        heroAnimatedIcons={[
          {
            Icon: MapIcon,
            position: "top-10 left-10 md:left-20",
            animationClass: "animate-float-slow",
          },
          {
            Icon: Compass,
            position: "bottom-10 right-10 md:right-20",
            animationClass: "animate-float-delayed",
          },
          {
            Icon: Globe,
            position: "top-20 right-10 md:right-32",
            animationClass: "animate-float",
          },
          {
            Icon: Calendar,
            position: "bottom-20 left-10 md:left-32",
            animationClass: "animate-float-slow",
          },
        ]}
        loading={isLoading || myPlansLoading}
        onClearFilters={clearFilters}
        onSearchChange={setSearchQuery}
        onToggleFilters={() => setShowFilters(!showFilters)}
        resultsCount={resultsCount}
        resultsLabel={t("travel.results", "Travel plans: {{count}}", {
          count: resultsCount,
        })}
        searchPlaceholder={t(
          "travel.search.placeholder",
          "Search travel plans..."
        )}
        searchQuery={searchQuery}
        showFilters={showFilters}
        title={t("nav.mobile.trips", "Trips")}
        useHeroMode={true}
        usePageLayout={false}
      >
        {myFilteredPlans.length > 0 && (
          <div className="mb-6 sm:mb-12">
            <h3 className="mb-3 font-semibold text-foreground text-lg sm:mb-6 sm:text-2xl">
              {t("travel.my.title", "My Travel Plans")}
            </h3>
            <ResultsGrid>
              {myFilteredPlans.map((plan) => (
                <TravelPlanCard key={plan.id} plan={plan} />
              ))}
            </ResultsGrid>
          </div>
        )}

        {currentUser && publicFilteredPlans.length > 0 && (
          <h3 className="mb-3 font-semibold text-foreground text-lg sm:mb-6 sm:text-2xl">
            {t("travel.publicPlans", "Public travel plans")}
          </h3>
        )}
        <InfiniteScrollContainer
          endMessage={
            <div className="text-center text-muted-foreground text-sm">
              {t("travel.endOfList", "You've seen all travel plans")}
            </div>
          }
          hasMore={hasNextPage}
          isEmpty={publicFilteredPlans.length === 0}
          isFetchingNextPage={isFetchingNextPage}
          isLoading={isLoading}
          onLoadMore={loadMore}
        >
          {publicFilteredPlans.length > 0 && (
            <InfiniteScrollGrid>
              {publicFilteredPlans.map((plan) => (
                <TravelPlanCard key={plan.id} plan={plan} />
              ))}
            </InfiniteScrollGrid>
          )}
          {resultsCount === 0 && hasActiveFilters && (
            <EmptyState
              description={t(
                "travel.noResults.description",
                "Try adjusting your filters or create your first travel plan"
              )}
              icon={MapPin}
              title={t("travel.noResults.title", "No travel plans found")}
            />
          )}
          {isNearlyEmpty && <NextSteps area="trips" />}
        </InfiniteScrollContainer>

        {/* Shared Plans Section */}
        {currentUser && shared.length > 0 && (
          <div className="mt-12">
            <h3 className="mb-3 font-semibold text-foreground text-lg sm:mb-6 sm:text-2xl">
              {t("travel.shared.title", "Shared with me")}
            </h3>
            <ResultsGrid>
              {shared.map((plan) => (
                <TravelPlanCard key={plan.id} plan={plan} variant="shared" />
              ))}
            </ResultsGrid>
          </div>
        )}
      </MainPageLayout>

      {/* Child Routes Outlet */}
      <Outlet />
    </TravelPageSEO>
  );
};

export default TravelPage;
