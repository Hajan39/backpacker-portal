import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "@tanstack/react-router";
import { ArrowLeft, Calendar, MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";
import { PageLayout } from "@/components/common/page-layout";
import { ShareButton } from "@/components/common/share-button";
import { TravelLogDetailSEO } from "@/components/seo/seo-wrapper";
import { TravelLogReactions } from "@/components/travel-logs/travel-log-reactions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/contexts/auth/auth-context";
import { getTravelLogById } from "@/services/travel-logs/travel-logs-service";
import { formatDate } from "@/utils/format-date";

const TravelLogDetailPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { logId } = useParams({ from: "/travel-logs/$logId" });

  const {
    data: log,
    isLoading: loading,
    error: queryError,
  } = useQuery({
    queryKey: ["travel-log", logId],
    queryFn: () => getTravelLogById(logId),
  });
  let error: string | null = null;
  if (queryError) {
    error =
      queryError instanceof Error
        ? queryError.message
        : t("travelLogs.errors.loadFailed", "Failed to load travel log");
  }

  if (loading) {
    return (
      <PageLayout title={t("travelLogs.detail.title", "Travel Story")}>
        <div className="flex items-center justify-center py-12">
          <p className="text-muted-foreground">
            {t("common.loading", "Loading...")}
          </p>
        </div>
      </PageLayout>
    );
  }

  if (error || !log) {
    return (
      <PageLayout title={t("travelLogs.detail.title", "Travel Story")}>
        <div className="rounded-lg bg-danger-soft p-4 text-danger">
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
          className="-mt-3 -ml-4 mb-2 flex items-center gap-2"
          onClick={() => navigate({ to: "/travel-logs" })}
          variant="ghost"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("travelLogs.backToStories", "Back to Stories")}
        </Button>

        {/* Main Content */}
        <Card className="gap-0 overflow-hidden py-0">
          {/* Header Image */}
          {log.photos && log.photos.length > 0 && (
            <div className="aspect-video bg-muted-strong">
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
            <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground text-sm">
                  {log.location && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin aria-hidden="true" className="size-4 shrink-0" />
                      {log.location}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar aria-hidden="true" className="size-4 shrink-0" />
                    {formatDate(log.created_at)}
                  </span>
                  <Badge
                    className={
                      log.visibility === "PUBLIC"
                        ? "bg-success-soft text-success"
                        : "bg-muted text-foreground"
                    }
                  >
                    {log.visibility === "PUBLIC"
                      ? t("travelLogs.visibility.public", "Public")
                      : t("travelLogs.visibility.private", "Private")}
                  </Badge>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <ShareButton
                  contentType="travel_log"
                  id={log.id}
                  title={log.title}
                />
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
              <p className="whitespace-pre-wrap text-foreground leading-relaxed">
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
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
                  {log.photos.slice(1).map((photo, index) => (
                    // biome-ignore lint/correctness/useImageSize: dynamic user photos with unknown dimensions
                    <img
                      alt={`${log.title} - ${index + 2}`}
                      className="aspect-square rounded-lg object-cover"
                      key={photo}
                      loading="lazy"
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
                className="text-primary hover:underline"
                params={{ uid: log.user_id }}
                to="/users/$uid"
              >
                {t("travelLogs.detail.viewProfile", "View Author Profile")}
              </Link>
            </div>
          </div>
        </Card>
      </PageLayout>
    </TravelLogDetailSEO>
  );
};

export default TravelLogDetailPage;
