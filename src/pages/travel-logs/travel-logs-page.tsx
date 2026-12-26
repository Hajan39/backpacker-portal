import { useNavigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { InfiniteScrollContainer } from "@/components/common/infinite-scroll-container";
import { MainPageLayout } from "@/components/layouts/main-page-layout";
import { TravelLogsPageSEO } from "@/components/seo/seo-wrapper";
import { TravelLogsList } from "@/components/travel-logs/travel-logs-list";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth/auth-context";
import { useInfiniteQueryPagination } from "@/hooks/use-infinite-query";
import { getPublicTravelLogs } from "@/services/travel-logs/travel-logs-service";

const TravelLogsPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();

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
    queryKey: ["travel-logs-public"],
    queryFn: (pagination) => getPublicTravelLogs({ pagination }),
    pageSize: 12,
  });

  return (
    <TravelLogsPageSEO>
      <MainPageLayout
        description={t(
          "travelLogs.description",
          "Trips written up by the people who took them"
        )}
        error={isError ? t("travelLogs.errors.loadListFailed") : undefined}
        headerExtra={
          currentUser ? (
            <div className="flex gap-2">
              <Button
                onClick={() => navigate({ to: "/user/travel-logs" })}
                variant="outline"
              >
                {t("travelLogs.myStories", "My Stories")}
              </Button>
              <Button
                className="flex items-center gap-2"
                onClick={() => navigate({ to: "/travel-logs/create" })}
              >
                <Plus className="h-5 w-5" />
                {t("travelLogs.shareStory", "Share Story")}
              </Button>
            </div>
          ) : undefined
        }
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
          />
        </InfiniteScrollContainer>
      </MainPageLayout>
    </TravelLogsPageSEO>
  );
};

export default TravelLogsPage;
