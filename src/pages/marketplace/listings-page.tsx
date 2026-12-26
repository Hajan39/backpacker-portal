import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import type L from "leaflet";
import { Car, DollarSign, MapPin, Package, ShoppingBag } from "lucide-react";
import {
  lazy,
  type ReactNode,
  Suspense,
  useCallback,
  useMemo,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import { PromotedListings } from "@/components/boost/promoted-listings";
import { EmptyState } from "@/components/common/empty-state";
import { FilterInput } from "@/components/common/filter-input";
import { FilterSelect } from "@/components/common/filter-select";
import {
  InfiniteScrollContainer,
  InfiniteScrollGrid,
} from "@/components/common/infinite-scroll-container";
import { ResultsGrid } from "@/components/common/results-grid";
import { AreaLinks } from "@/components/layout/area-links";
import { requestAuth } from "@/components/layout/auth-events";
import { MainPageLayout } from "@/components/layouts/main-page-layout";
import { ListingCard } from "@/components/listings/listing-card";
import {
  type ViewMode,
  ViewToggle,
} from "@/components/marketplace/view-toggle";
import { SEOHead } from "@/components/seo/seo-head";
import { MarketplacePageSEO } from "@/components/seo/seo-wrapper";
import { NextSteps } from "@/components/start/next-steps";
import { Segmented, SegmentedItem } from "@/components/ui/segmented";
import { WatchButton } from "@/components/watches/watch-button";
import { useAuth } from "@/contexts/auth/auth-context";
import { useActiveFilters } from "@/hooks/use-active-filters";
import { useInfiniteQueryPagination } from "@/hooks/use-infinite-query";
import { useTrackSearch } from "@/hooks/use-track-search";
import { getActiveListings } from "@/services/listings/listings-service";
import { watchFromFilters } from "@/services/watches/watch-criteria";
import { isFeatureEnabled } from "@/settings/features";
import type { ListingFilters, MapBounds } from "@/types/listings";
import { LISTING_CATEGORIES, LISTING_CONDITION } from "@/types/listings";
import {
  getListingCategoryLabel,
  getListingConditionLabel,
} from "@/utils/listing-labels";

/** The marketplace has its own texts for search engines. */
function RentalsSEO({ children }: { children: ReactNode }) {
  const { t } = useTranslation("rentals");
  return (
    <>
      <SEOHead description={t("subtitle")} title={t("title")} />
      {children}
    </>
  );
}

const ListingsMap = lazy(() =>
  import("@/components/marketplace/listings-map").then((m) => ({
    default: m.ListingsMap,
  }))
);

/** With so few adverts the page also says how to add one. */
const FEW = 6;

// What travellers sell and buy in.
const FILTER_CURRENCIES = [
  "AUD",
  "CAD",
  "CZK",
  "EUR",
  "GBP",
  "JPY",
  "NZD",
  "USD",
];

type ListingsPageProps = {
  /** What members sell, or what they lend. */
  mode?: "sale" | "rent";
};

const ListingsPage: React.FC<ListingsPageProps> = ({ mode = "sale" }) => {
  const { t, i18n } = useTranslation(
    mode === "rent" ? ["translation", "rentals"] : "translation"
  );
  const forRent = mode === "rent";
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [filters, setFilters] = useState<ListingFilters>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [mapBounds, setMapBounds] = useState<MapBounds | null>(null);
  const [selectedListingId, setSelectedListingId] = useState<string | null>(
    null
  );

  // Prepare filters for query
  const filtersWithSearch = useMemo(
    () => ({
      ...filters,
      search: searchQuery.trim() || undefined,
    }),
    [filters, searchQuery]
  );

  // Use infinite query for listings (only for list view)
  const {
    data: listings,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    loadMore,
    isError,
    error: queryError,
  } = useInfiniteQueryPagination({
    queryKey: ["listings", mode],
    queryFn: ({ offset, limit }) =>
      getActiveListings({
        filters: filtersWithSearch,
        pagination: { limit, offset },
        forRent,
      }),
    pageSize: 20,
    filters: filtersWithSearch,
    enabled: viewMode === "list", // Only load when in list view
  });

  const clearFilters = () => {
    setFilters({});
    setSearchQuery("");
  };

  const hasActiveFilters = useMemo(
    () =>
      searchQuery.trim() ||
      Object.values(filters).some((value) => {
        if (value === undefined || value === null || value === "") {
          return false;
        }
        if (typeof value === "number" && value === 0) {
          return false;
        }
        return true;
      }),
    [filters, searchQuery]
  );

  const categoryValue = filters.category
    ? getListingCategoryLabel(t, filters.category)
    : undefined;
  const conditionValue = filters.condition
    ? getListingConditionLabel(t, filters.condition)
    : undefined;

  // Create active filters array for display
  const activeFilters = useActiveFilters(
    useMemo(
      () => [
        {
          label: t("common.search.label", "Search"),
          value: searchQuery,
          onRemove: () => setSearchQuery(""),
        },
        {
          label: t("listings.filters.category", "Category"),
          value: categoryValue,
          onRemove: () =>
            setFilters((prev) => {
              const { category: _omittedCategory, ...rest } = prev;
              return rest;
            }),
        },
        {
          label: t("listings.filters.condition", "Condition"),
          value: conditionValue,
          onRemove: () =>
            setFilters((prev) => {
              const { condition: _omittedCondition, ...rest } = prev;
              return rest;
            }),
        },
        {
          label: t("listings.filters.location", "Location"),
          value: filters.location,
          onRemove: () =>
            setFilters((prev) => {
              const { location: _omittedLocation, ...rest } = prev;
              return rest;
            }),
        },
        {
          label: t("listings.filters.minPrice", "Min Price"),
          value: filters.min_price
            ? `${filters.min_price.toLocaleString(i18n.language)} ${filters.currency ?? "CZK"}`
            : undefined,
          onRemove: () =>
            setFilters((prev) => {
              const { min_price: _omittedMinPrice, ...rest } = prev;
              return rest;
            }),
        },
        {
          label: t("listings.filters.maxPrice", "Max Price"),
          value: filters.max_price
            ? `${filters.max_price.toLocaleString(i18n.language)} ${filters.currency ?? "CZK"}`
            : undefined,
          onRemove: () =>
            setFilters((prev) => {
              const { max_price: _omittedMaxPrice, ...rest } = prev;
              return rest;
            }),
        },
        {
          label: t("listings.filters.currency", "Currency"),
          value:
            filters.currency && !filters.min_price && !filters.max_price
              ? filters.currency
              : undefined,
          onRemove: () =>
            setFilters((prev) => {
              const { currency: _omittedCurrency, ...rest } = prev;
              return rest;
            }),
        },
      ],
      [filters, searchQuery, t, categoryValue, conditionValue, i18n.language]
    )
  );

  const handleMapBoundsChange = useCallback(
    (bounds: L.LatLngBounds) => {
      if (viewMode === "combined") {
        const mapBounds: MapBounds = {
          north: bounds.getNorth(),
          south: bounds.getSouth(),
          east: bounds.getEast(),
          west: bounds.getWest(),
        };
        setMapBounds(mapBounds);
      }
    },
    [viewMode]
  );

  // For map/combined view we need every matching listing at once (no
  // pagination) so all markers are on the map. Filters are applied
  // server-side; keepPreviousData keeps the markers on screen while a filter
  // change refetches instead of flashing an empty map.
  const { data: allListingsForMap = [], isLoading: mapLoading } = useQuery({
    queryKey: ["listings-map", mode, filtersWithSearch],
    queryFn: () => getActiveListings({ filters: filtersWithSearch, forRent }),
    enabled: viewMode === "map" || viewMode === "combined",
    placeholderData: keepPreviousData,
  });

  // Filter listings by map bounds for combined view
  const visibleListings = useMemo(() => {
    if (viewMode === "combined" && mapBounds) {
      return allListingsForMap.filter((listing) => {
        const loc = listing.primary_location;
        if (!loc || loc.latitude === null || loc.longitude === null) {
          return false;
        }
        return (
          loc.latitude >= mapBounds.south &&
          loc.latitude <= mapBounds.north &&
          loc.longitude >= mapBounds.west &&
          loc.longitude <= mapBounds.east
        );
      });
    }
    if (viewMode === "list") {
      return listings;
    }
    return allListingsForMap;
  }, [listings, allListingsForMap, viewMode, mapBounds]);

  useTrackSearch(
    forRent ? "rent" : "sale",
    hasActiveFilters ? JSON.stringify(filtersWithSearch) : null,
    viewMode === "list" && !isLoading ? listings.length : undefined
  );

  const createButton = {
    label: t("listings.createNew", "Create Listing"),
    onClick: () => {
      if (currentUser) {
        void navigate({
          to: "/me/listings/create",
          search: forRent ? { for: "rent" } : {},
        });
      } else {
        requestAuth({
          mode: "register",
          next: `/me/listings/create${forRent ? "?for=rent" : ""}`,
        });
      }
    },
  };
  const isNearlyEmpty =
    !(hasActiveFilters || isError || hasNextPage) && listings.length < FEW;

  const filtersContent = (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      <FilterSelect
        id="category-filter"
        label={t("listings.filters.category", "Category")}
        onChange={(value) =>
          setFilters((prev) => ({
            ...prev,
            category: value || undefined,
          }))
        }
        options={Object.entries(LISTING_CATEGORIES)
          .filter(([, value]) => !(forRent && value === "vehicle"))
          .map(([_key, value]) => ({
            value,
            label: getListingCategoryLabel(t, value),
          }))}
        value={filters.category || ""}
      />

      <FilterSelect
        id="condition-filter"
        label={t("listings.filters.condition", "Condition")}
        onChange={(value) =>
          setFilters((prev) => ({
            ...prev,
            condition: value || undefined,
          }))
        }
        options={Object.entries(LISTING_CONDITION).map(([_key, value]) => ({
          value,
          label: getListingConditionLabel(t, value),
        }))}
        value={filters.condition || ""}
      />

      <FilterInput
        id="location-filter"
        label={t("listings.filters.location", "Location")}
        onChange={(value) =>
          setFilters((prev) => ({
            ...prev,
            location: value || undefined,
          }))
        }
        placeholder={t("listings.filters.locationExample", "e.g. Prague")}
        value={filters.location || ""}
      />

      <FilterInput
        id="min-price-filter"
        label={t("listings.filters.minPrice", "Min Price")}
        onChange={(value) =>
          setFilters((prev) => ({
            ...prev,
            min_price: value ? Number(value) : undefined,
          }))
        }
        placeholder="0"
        type="number"
        value={filters.min_price?.toString() || ""}
      />

      <FilterInput
        id="max-price-filter"
        label={t("listings.filters.maxPrice", "Max Price")}
        onChange={(value) =>
          setFilters((prev) => ({
            ...prev,
            max_price: value ? Number(value) : undefined,
          }))
        }
        placeholder="∞"
        type="number"
        value={filters.max_price?.toString() || ""}
      />

      <FilterSelect
        id="currency-filter"
        label={t("listings.filters.currency", "Currency")}
        onChange={(value) =>
          setFilters((prev) => ({
            ...prev,
            currency: value || undefined,
          }))
        }
        options={FILTER_CURRENCIES.map((code) => ({
          value: code,
          label: code,
        }))}
        value={filters.currency || ""}
      />
    </div>
  );

  const title = forRent
    ? t("rentals:title")
    : t("listings.title", "Marketplace");
  const description = forRent
    ? t("rentals:subtitle")
    : t(
        "listings.description",
        "Browse vehicles, gear, and equipment for sale"
      );
  const Page = forRent ? RentalsSEO : MarketplacePageSEO;

  return (
    <Page>
      <MainPageLayout
        activeFilters={activeFilters}
        beforeContent={
          isFeatureEnabled("watches") && (
            <WatchButton
              criteria={watchFromFilters(
                filters,
                searchQuery,
                forRent ? "rental" : "listing"
              )}
              leftOut={Boolean(filters.condition || filters.min_price)}
            />
          )
        }
        beforeSearch={
          <>
            <AreaLinks area="market" />
            {isFeatureEnabled("rentals") && (
              <Segmented asChild className="mb-3 flex w-full sm:max-w-xs">
                <nav aria-label={title}>
                  <SegmentedItem asChild className="flex-1">
                    <Link
                      aria-current={forRent ? undefined : "page"}
                      to="/marketplace/listings"
                    >
                      {t("listings.rental.buy", "Buy")}
                    </Link>
                  </SegmentedItem>
                  <SegmentedItem asChild className="flex-1">
                    <Link
                      aria-current={forRent ? "page" : undefined}
                      to="/marketplace/rentals"
                    >
                      {t("listings.rental.rent", "Borrow")}
                    </Link>
                  </SegmentedItem>
                </nav>
              </Segmented>
            )}
          </>
        }
        createButton={createButton}
        description={description}
        error={
          isError
            ? (queryError as Error)?.message ||
              t("common.error", "Something went wrong")
            : undefined
        }
        filtersContent={filtersContent}
        hasActiveFilters={Boolean(hasActiveFilters)}
        heroAnimatedIcons={[
          {
            Icon: ShoppingBag,
            position: "top-10 left-10 md:left-20",
            animationClass: "animate-float-slow",
          },
          {
            Icon: Car,
            position: "bottom-10 right-10 md:right-20",
            animationClass: "animate-float-delayed",
          },
          {
            Icon: DollarSign,
            position: "top-20 right-10 md:right-32",
            animationClass: "animate-float",
          },
          {
            Icon: MapPin,
            position: "bottom-20 left-10 md:left-32",
            animationClass: "animate-float-slow",
          },
        ]}
        loading={viewMode === "list" ? isLoading : mapLoading}
        onClearFilters={clearFilters}
        onSearchChange={setSearchQuery}
        onToggleFilters={() => setShowFilters(!showFilters)}
        resultsAside={
          <ViewToggle onViewModeChange={setViewMode} viewMode={viewMode} />
        }
        resultsCount={visibleListings.length}
        resultsLabel={t("listings.results", "Listings: {{count}}", {
          count: visibleListings.length,
        })}
        searchPlaceholder={t(
          "listings.search.placeholder",
          "Search listings..."
        )}
        searchQuery={searchQuery}
        showFilters={showFilters}
        title={title}
        useHeroMode={true}
        usePageLayout={false}
      >
        {viewMode === "list" && !forRent && (
          <PromotedListings filters={filtersWithSearch} />
        )}
        {viewMode === "list" && (
          <InfiniteScrollContainer
            endMessage={
              <div className="text-center text-muted-foreground text-sm">
                {t("listings.endOfList", "You've seen all available listings")}
              </div>
            }
            hasMore={hasNextPage}
            isEmpty={listings.length === 0}
            isFetchingNextPage={isFetchingNextPage}
            isLoading={isLoading}
            onLoadMore={loadMore}
          >
            {listings.length > 0 ? (
              <InfiniteScrollGrid>
                {listings.map((listing) => (
                  <ListingCard
                    key={listing.id}
                    listing={listing}
                    placement="results"
                    showActions={false}
                  />
                ))}
              </InfiniteScrollGrid>
            ) : (
              hasActiveFilters && (
                <EmptyState
                  description={t(
                    "listings.noResults.description",
                    "Try adjusting your filters or search term"
                  )}
                  icon={Package}
                  title={t("listings.noResults.title", "No listings found")}
                />
              )
            )}
            {isNearlyEmpty && <NextSteps area={mode} />}
          </InfiniteScrollContainer>
        )}

        {viewMode === "map" && (
          <div className="h-[calc(100vh-300px)] min-h-[600px]">
            <Suspense
              fallback={
                <div className="flex h-full items-center justify-center rounded-lg border bg-muted/50">
                  <p className="text-muted-foreground text-sm">
                    {t("common.loadingMap", "Loading map…")}
                  </p>
                </div>
              }
            >
              <ListingsMap
                height="100%"
                listings={allListingsForMap}
                onBoundsChange={handleMapBoundsChange}
                selectedListingId={selectedListingId}
              />
            </Suspense>
          </div>
        )}

        {viewMode === "combined" && (
          <div className="flex h-[calc(100vh-300px)] min-h-[600px] gap-4">
            {/* Left side - Cards (1/3) */}
            <div className="w-1/3 overflow-y-auto pr-2">
              <ResultsGrid>
                {visibleListings.length > 0 ? (
                  visibleListings.map((listing) => (
                    // biome-ignore lint/a11y/useSemanticElements: interactive card selection requires role="button"
                    <div
                      className={
                        selectedListingId === listing.id
                          ? "rounded-lg ring-2 ring-primary"
                          : ""
                      }
                      key={listing.id}
                      onClick={() => setSelectedListingId(listing.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          setSelectedListingId(listing.id);
                        }
                      }}
                      role="button"
                      tabIndex={0}
                    >
                      <ListingCard listing={listing} showActions={false} />
                    </div>
                  ))
                ) : (
                  <EmptyState
                    description={t(
                      "listings.noResults.description",
                      "Try adjusting your filters or search term"
                    )}
                    icon={Package}
                    title={t("listings.noResults.title", "No listings found")}
                  />
                )}
              </ResultsGrid>
            </div>

            {/* Right side - Map (2/3) */}
            <div className="w-2/3">
              <Suspense
                fallback={
                  <div className="flex h-full items-center justify-center rounded-lg border bg-muted/50">
                    <p className="text-muted-foreground text-sm">
                      {t("common.loadingMap", "Loading map…")}
                    </p>
                  </div>
                }
              >
                <ListingsMap
                  height="100%"
                  listings={allListingsForMap}
                  onBoundsChange={handleMapBoundsChange}
                  selectedListingId={selectedListingId}
                />
              </Suspense>
            </div>
          </div>
        )}
      </MainPageLayout>
    </Page>
  );
};

export default ListingsPage;
