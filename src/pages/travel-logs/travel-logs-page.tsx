import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { MainPageLayout } from "@/components/layouts/main-page-layout";
import { TravelLogsPageSEO } from "@/components/seo/seo-wrapper";
import { TravelLogsList } from "@/components/travel-logs/travel-logs-list";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth/auth-context";
import { getPublicTravelLogs } from "@/services/travel-logs/travel-logs-service";

const TravelLogsPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const {
    data: logs = [],
    isLoading: loading,
    error: queryError,
  } = useQuery({
    queryKey: ["travel-logs-public"],
    queryFn: () => getPublicTravelLogs(),
  });
  let error: string | null = null;
  if (queryError) {
    error =
      queryError instanceof Error
        ? queryError.message
        : t("travelLogs.errors.loadListFailed", "Failed to load travel logs");
  }

  return (
    <TravelLogsPageSEO>
      <MainPageLayout
        description={t(
          "travelLogs.description",
          "Trips written up by the people who took them"
        )}
        error={error}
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
        resultsCount={logs.length}
        title={t("travelLogs.title", "Travel Stories")}
        useHeroMode={true}
        usePageLayout={false}
      >
        <div className="bg-muted py-8">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <TravelLogsList
              emptyMessage={t(
                "travelLogs.noStories",
                "No public travel stories yet. Be the first to share!"
              )}
              loading={loading}
              logs={logs}
            />
          </div>
        </div>
      </MainPageLayout>
    </TravelLogsPageSEO>
  );
};

export default TravelLogsPage;
