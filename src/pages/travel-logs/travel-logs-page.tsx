import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { InfiniteScrollContainer } from "@/components/common/infinite-scroll-container";
import { MainPageLayout } from "@/components/layouts/main-page-layout";
import { TravelLogsPageSEO } from "@/components/seo/seo-wrapper";
import { TravelLogsList } from "@/components/travel-logs/travel-logs-list";
import { Button } from "@/components/ui/button";
import { Segmented, SegmentedItem } from "@/components/ui/segmented";
import { useAuth } from "@/contexts/auth/auth-context";
import { useInfiniteQueryPagination } from "@/hooks/use-infinite-query";
import { getRatings } from "@/services/travel-logs/ratings-service";
import { getPublicTravelLogs } from "@/services/travel-logs/travel-logs-service";
import type { TravelLogKind } from "@/types/travel-logs";

const KINDS = [
  [undefined, "all"],
  ["story", "stories"],
  ["article", "articles"],
] as const;

const TravelLogsPage: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const [kind, setKind] = useState<TravelLogKind>();

  const {
    data: logs,
    isLoading: loading,
    isError,
    isFetchingNextPage,
    isNextPageError,
    hasNextPage,
    loadMore,
    pages,
  } = useInfiniteQueryPagination({
    queryKey: ["travel-logs-public", kind ?? "all"],
    queryFn: (pagination) =>
      getPublicTravelLogs({ pagination, filters: { kind } }),
    pageSize: 12,
  });
  // The list is complete without the numbers, so it does not wait for them.
  const ids = logs.map(({ id }) => id);
  const { data: ratings } = useQuery({
    queryKey: ["travel-logs-public", "ratings", ids],
    queryFn: () => getRatings(ids),
    enabled: ids.length > 0,
    placeholderData: keepPreviousData,
  });

  return (
    <TravelLogsPageSEO>
      <MainPageLayout
        beforeContent={
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <Segmented aria-label={t("travelLogs.title")} role="group">
              {KINDS.map(([value, label]) => (
                <SegmentedItem
                  aria-pressed={kind === value}
                  key={label}
                  onClick={() => setKind(value)}
                >
                  {t(`travelLogs.kind.${label}`)}
                </SegmentedItem>
              ))}
            </Segmented>
            <div className="flex flex-wrap gap-2">
              {currentUser && (
                <Button asChild variant="outline">
                  <Link to="/user/travel-logs">
                    {t("travelLogs.myStories")}
                  </Link>
                </Button>
              )}
              <Button asChild>
                <Link to="/travel-logs/create">
                  <Plus aria-hidden="true" />
                  {t("travelLogs.write")}
                </Link>
              </Button>
            </div>
          </div>
        }
        description={t("travelLogs.description")}
        error={isError ? t("travelLogs.errors.loadListFailed") : undefined}
        loading={loading}
        resultsLabel=""
        title={t("travelLogs.title", "Travel Stories")}
        useHeroMode={true}
        usePageLayout={false}
      >
        <InfiniteScrollContainer
          endMessage={null}
          hasMore={hasNextPage}
          isEmpty={logs.length === 0}
          isFetchingNextPage={isFetchingNextPage}
          isNextPageError={isNextPageError}
          onLoadMore={loadMore}
          pages={pages}
        >
          <TravelLogsList
            emptyMessage={t(
              "travelLogs.noStories",
              "No public travel stories yet. Be the first to share!"
            )}
            loading={loading}
            logs={logs}
            ratings={ratings}
          />
        </InfiniteScrollContainer>
      </MainPageLayout>
    </TravelLogsPageSEO>
  );
};

export default TravelLogsPage;
