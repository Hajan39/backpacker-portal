import { useNavigate } from "@tanstack/react-router";
import { BookOpen, Camera, Heart, Plane, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { MainPageLayout } from "@/components/layouts/main-page-layout";
import { TravelLogsPageSEO } from "@/components/seo/seo-wrapper";
import { TravelLogsList } from "@/components/travel-logs/travel-logs-list";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth/auth-context";
import { getPublicTravelLogs } from "@/services/travel-logs/travel-logs-service";
import type { TravelLog } from "@/types/travel-logs";

const TravelLogsPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [logs, setLogs] = useState<TravelLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadLogs = async () => {
      try {
        const data = await getPublicTravelLogs();
        setLogs(data);
      } catch (err) {
        console.error("Error loading travel logs:", err);
        setError(
          err instanceof Error
            ? err.message
            : t(
                "travelLogs.errors.loadListFailed",
                "Failed to load travel logs"
              )
        );
      } finally {
        setLoading(false);
      }
    };

    loadLogs();
  }, [t]);

  return (
    <TravelLogsPageSEO>
      <MainPageLayout
        description={t(
          "travelLogs.description",
          "Explore adventures and experiences from travelers around the world"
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
        heroAnimatedIcons={[
          {
            Icon: Camera,
            position: "top-10 left-10 md:left-20",
            animationClass: "animate-float-slow",
          },
          {
            Icon: Plane,
            position: "bottom-10 right-10 md:right-20",
            animationClass: "animate-float-delayed",
          },
          {
            Icon: Heart,
            position: "top-20 right-10 md:right-32",
            animationClass: "animate-float",
          },
          {
            Icon: BookOpen,
            position: "bottom-20 left-10 md:left-32",
            animationClass: "animate-float-slow",
          },
        ]}
        loading={loading}
        resultsCount={logs.length}
        title={t("travelLogs.title", "Travel Stories")}
        useHeroMode={true}
        usePageLayout={false}
      >
        <div className="bg-gray-50 py-8">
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
