import { Link, useNavigate, useParams } from "@tanstack/react-router";
import dayjs from "dayjs";
import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { PageLayout } from "@/components/common/page-layout";
import { ShareButton } from "@/components/common/share-button";
import { TravelLogDetailSEO } from "@/components/seo/seo-wrapper";
import { TravelLogReactions } from "@/components/travel-logs/travel-log-reactions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth/auth-context";
import { getTravelLogById } from "@/services/travel-logs/travel-logs-service";
import type { TravelLog } from "@/types/travel-logs";

const TravelLogDetailPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { logId } = useParams({ from: "/travel-logs/$logId" });
  const [log, setLog] = useState<TravelLog | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadLog = async () => {
      try {
        const data = await getTravelLogById(logId);
        if (!data) {
          setError(t("travelLogs.errors.notFound", "Travel log not found"));
          return;
        }
        setLog(data);
      } catch (err) {
        console.error("Error loading travel log:", err);
        setError(
          err instanceof Error
            ? err.message
            : t("travelLogs.errors.loadFailed", "Failed to load travel log")
        );
      } finally {
        setLoading(false);
      }
    };

    loadLog();
  }, [logId, t]);

  if (loading) {
    return (
      <PageLayout title={t("travelLogs.detail.title", "Travel Story")}>
        <div className="flex items-center justify-center py-12">
          <p className="text-gray-500">{t("common.loading", "Loading...")}</p>
        </div>
      </PageLayout>
    );
  }

  if (error || !log) {
    return (
      <PageLayout title={t("travelLogs.detail.title", "Travel Story")}>
        <div className="rounded-lg bg-red-50 p-4 text-red-800">
          {error || t("travelLogs.errors.notFound", "Travel log not found")}
        </div>
      </PageLayout>
    );
  }

  const isOwner = currentUser?.id === log.user_id;

  return (
    <TravelLogDetailSEO
      description={log.content?.substring(0, 160)}
      title={log.title}
    >
      <PageLayout maxWidth="xl" title={log.title}>
        {/* Back Button */}
        <Button
          className="mb-4 flex items-center gap-2"
          onClick={() => navigate({ to: "/travel-logs" })}
          variant="ghost"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("travelLogs.backToStories", "Back to Stories")}
        </Button>

        {/* Main Content */}
        <div className="overflow-hidden rounded-lg bg-white shadow">
          {/* Header Image */}
          {log.photos && log.photos.length > 0 && (
            <div className="aspect-video bg-gray-200">
              {/* biome-ignore lint/correctness/useImageSize: dynamic user photo */}
              <img
                alt={log.title}
                className="h-full w-full object-cover"
                src={log.photos[0]}
              />
            </div>
          )}

          <div className="p-6">
            {/* Title & Meta */}
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h1 className="mb-2 font-bold text-3xl text-gray-900">
                  {log.title}
                </h1>
                <div className="flex items-center gap-3 text-gray-500 text-sm">
                  {log.location && <span>📍 {log.location}</span>}
                  <span>
                    📅{" "}
                    {log.created_at
                      ? dayjs(log.created_at).format("DD.MM.YYYY HH:mm")
                      : ""}
                  </span>
                  <Badge
                    className={
                      log.visibility === "PUBLIC"
                        ? "bg-green-100 text-green-800"
                        : "bg-gray-100 text-gray-800"
                    }
                  >
                    {log.visibility === "PUBLIC"
                      ? t("travelLogs.visibility.public", "🌍 Public")
                      : t("travelLogs.visibility.private", "🔒 Private")}
                  </Badge>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <ShareButton title={log.title} />
                {isOwner && (
                  <Button
                    onClick={() =>
                      navigate({
                        to: "/travel-logs/$logId/edit",
                        params: { logId },
                      })
                    }
                  >
                    {t("common.edit", "Edit")}
                  </Button>
                )}
              </div>
            </div>

            {/* Content */}
            <div className="prose max-w-none">
              <p className="whitespace-pre-wrap text-gray-700 leading-relaxed">
                {log.content}
              </p>
            </div>

            {/* Reactions */}
            <TravelLogReactions className="mt-4" logId={log.id} />

            {/* Photo Gallery */}
            {log.photos && log.photos.length > 1 && (
              <div className="mt-6">
                <h3 className="mb-3 font-semibold text-lg">
                  {t("travelLogs.detail.photos", "Photos")}
                </h3>
                <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                  {log.photos.slice(1).map((photo, index) => (
                    // biome-ignore lint/correctness/useImageSize: dynamic user photos with unknown dimensions
                    <img
                      alt={`${log.title} - ${index + 2}`}
                      className="aspect-square rounded-lg object-cover"
                      key={photo}
                      src={photo}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Author */}
            <div className="mt-6 border-t pt-6">
              <h3 className="mb-2 font-semibold text-lg">
                {t("travelLogs.detail.author", "Author")}
              </h3>
              <Link
                className="text-blue-600 hover:underline"
                params={{ uid: log.user_id }}
                to="/users/$uid"
              >
                {t("travelLogs.detail.viewProfile", "View Author Profile")}
              </Link>
            </div>
          </div>
        </div>
      </PageLayout>
    </TravelLogDetailSEO>
  );
};

export default TravelLogDetailPage;
