import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "@tanstack/react-router";
import { ArrowLeft, Calendar, MapPin } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { PageLayout } from "@/components/common/page-layout";
import { ShareButton } from "@/components/common/share-button";
import { TravelLogDetailSEO } from "@/components/seo/seo-wrapper";
import { StoryRating } from "@/components/travel-logs/story-rating";
import { ReturnedNote, StoryState } from "@/components/travel-logs/story-state";
import { StoryText } from "@/components/travel-logs/story-text";
import { ReportButton } from "@/components/trust/report-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/native-select";
import { MemberAvatar } from "@/components/user/member-avatar";
import { MemberLinks } from "@/components/user/member-links";
import { useAuth } from "@/contexts/auth/auth-context";
import { getTravelLogById } from "@/services/travel-logs/travel-logs-service";
import { UserService } from "@/services/user/user-service";
import { formatDate } from "@/utils/format-date";
import { languageName, storyIn, versionsOf } from "@/utils/story-versions";

const TravelLogDetailPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [chosen, setChosen] = useState<string>();
  const language = chosen ?? i18n.resolvedLanguage ?? "en";
  const { logId } = useParams({ from: "/travel-logs/$logId" });

  const {
    data: log,
    isLoading: loading,
    error: queryError,
  } = useQuery({
    queryKey: ["travel-log", logId],
    queryFn: () => getTravelLogById(logId),
  });
  // Nobody for a profile that is not public.
  const { data: author } = useQuery({
    queryKey: ["travel-log", logId, "author"],
    queryFn: () => UserService.getPublicProfileByUserId(log?.user_id ?? ""),
    enabled: Boolean(log),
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
  const text = storyIn(log, language);
  const languages = [log.language, ...Object.keys(versionsOf(log))].filter(
    (code): code is string => Boolean(code)
  );

  return (
    <TravelLogDetailSEO
      description={text.content.substring(0, 160)}
      title={text.title}
    >
      <PageLayout maxWidth="xl" title={text.title}>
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
                alt={text.title}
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
                  {log.kind === "article" && (
                    <Badge variant="secondary">
                      {t("travelLogs.kind.article")}
                    </Badge>
                  )}
                  {isOwner && <StoryState log={log} />}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <ShareButton
                  contentType="travel_log"
                  id={log.id}
                  title={text.title}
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

            {isOwner && log.review_note && (
              <ReturnedNote className="mb-4" log={log} />
            )}
            {languages.length > 1 && (
              <label className="mb-6 flex max-w-xs flex-col gap-1.5 font-medium text-sm">
                {t("travelLogs.readIn")}
                <NativeSelect
                  onChange={(event) => setChosen(event.target.value)}
                  value={text.language}
                >
                  {languages.map((code) => (
                    <option key={code} value={code}>
                      {languageName(code, i18n.resolvedLanguage ?? "en")}
                    </option>
                  ))}
                </NativeSelect>
              </label>
            )}
            <StoryText lang={text.language} text={text.content} />

            {/* Photo Gallery */}
            {log.photos && log.photos.length > 1 && (
              <div className="mt-6">
                <h2 className="mb-3 font-semibold text-lg">
                  {t("travelLogs.detail.photos", "Photos")}
                </h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
                  {log.photos.slice(1).map((photo, index) => (
                    // biome-ignore lint/correctness/useImageSize: dynamic user photos with unknown dimensions
                    <img
                      alt={`${text.title} - ${index + 2}`}
                      className="aspect-square rounded-lg object-cover"
                      key={photo}
                      loading="lazy"
                      src={photo}
                    />
                  ))}
                </div>
              </div>
            )}

            {log.visibility === "PUBLIC" && (
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t pt-6">
                <StoryRating isOwner={isOwner} logId={log.id} />
                {!isOwner && <ReportButton id={log.id} type="story" />}
              </div>
            )}

            {author && (
              <div className="mt-6 border-t pt-6" data-testid="author-box">
                <h2 className="mb-2 font-semibold text-lg">
                  {t("travelLogs.detail.author")}
                </h2>
                <Link
                  className="inline-flex min-h-11 items-center gap-3 text-primary hover:underline"
                  params={{ uid: log.user_id }}
                  to="/users/$uid"
                >
                  <MemberAvatar
                    name={author.name}
                    photo={author.profile_picture}
                  />
                  {author.name}
                </Link>
                {author.profile_data?.links_under_stories && (
                  <MemberLinks
                    className="-ml-3 mt-1 flex flex-wrap"
                    links={author.profile_data.social_media}
                  />
                )}
              </div>
            )}
          </div>
        </Card>
        <Button asChild className="mt-6" variant="outline">
          <Link to="/travel-logs/create">{t("travelLogs.write")}</Link>
        </Button>
      </PageLayout>
    </TravelLogDetailSEO>
  );
};

export default TravelLogDetailPage;
