import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "@tanstack/react-router";
import {
  ArrowLeft,
  BookOpen,
  Briefcase,
  ExternalLink,
  LogIn,
  MapPin,
  MessageCircle,
  ShieldAlert,
} from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { AdSlot } from "@/components/ads/ad-slot";
import { FavoriteButton } from "@/components/common/favorite-button";
import { LoadFailed } from "@/components/common/load-failed";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { OthersOnly, OwnerBar } from "@/components/common/owner-bar";
import { ShareButton } from "@/components/common/share-button";
import { CheckedJobMark } from "@/components/employers/checked-mark";
import { EmployerJobLink } from "@/components/employers/employer-job-link";
import { ApplyJobForm } from "@/components/forms/jobs/apply-job-form";
import { JobCard } from "@/components/jobs/job-card";
import { JobDescription } from "@/components/jobs/job-description";
import { JobPerkBadges } from "@/components/jobs/job-perks";
import { categoryLabel, payLabel } from "@/components/jobs/labels";
import { SourceCredits } from "@/components/jobs/source-credits";
import { requestAuth } from "@/components/layout/auth-events";
import { JobDetailSEO, JobsPageSEO } from "@/components/seo/seo-wrapper";
import { ReportButton } from "@/components/trust/report-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/contexts/auth/auth-context";
import { useMessages } from "@/contexts/messages/messages-context";
import { useAnalytics } from "@/hooks/use-analytics";
import { JobsService } from "@/services/jobs/jobs-service";
import { isFeatureEnabled } from "@/settings/features";
import { refresh } from "@/settings/refresh";
import type { CreateConversationData } from "@/types/messages";
import { isJobExpired } from "@/utils/job-expiry";
import {
  countryName,
  GUIDE_SLUGS,
  guideHref,
  humanize,
  jobPlace,
  relativeDate,
  sourceName,
} from "@/utils/job-format";
import { getJobPay } from "@/utils/job-pay";
import { rememberJob } from "@/utils/recent-jobs";
import { showError } from "@/utils/toast";

type BadgeVariant = "default" | "destructive" | "secondary";

const HTTP_URL = /^https?:\/\//i;
const WWW_PREFIX = /^www\./;
const SIMILAR_JOBS_FETCH = 5;
const SIMILAR_JOBS_SHOWN = 4;

function getBadgeVariant(status: string | null): BadgeVariant {
  if (status === "ACCEPTED") {
    return "default";
  }
  if (status === "REJECTED") {
    return "destructive";
  }
  return "secondary";
}

/** "www.example.com/path" -> "example.com", or null for anything unusable. */
function hostOf(url: string | null | undefined): string | null {
  if (!(url && HTTP_URL.test(url))) {
    return null;
  }
  try {
    return new URL(url).hostname.replace(WWW_PREFIX, "");
  } catch {
    return null;
  }
}

const LocationsMap = lazy(() =>
  import("@/components/maps/locations-map").then((m) => ({
    default: m.LocationsMap,
  }))
);

const cardClass =
  "rounded-xl border border-border bg-card p-4 shadow-xs sm:p-6";

const Shell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { t } = useTranslation();
  return (
    <div className="bg-page-wash pt-1 pb-12 sm:pt-4">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Link
          className="mb-4 inline-flex min-h-11 items-center gap-1.5 font-medium text-muted-foreground text-sm hover:text-primary"
          to="/marketplace/jobs"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("jobs.actions.allJobs", "All jobs")}
        </Link>
        {children}
      </div>
    </div>
  );
};

const JobDetailPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { currentUser } = useAuth();
  const { openOrStartConversation } = useMessages();
  const { trackJobEvent } = useAnalytics();
  const { jobId } = useParams({ from: "/marketplace/jobs/$jobId" });
  const navigate = useNavigate();
  const [showApplyDialog, setShowApplyDialog] = useState(false);
  const [messagingLoading, setMessagingLoading] = useState(false);
  const [justApplied, setJustApplied] = useState(false);
  const queryClient = useQueryClient();

  // Job details are public: anyone can read a posting and follow it to the
  // employer. Only in-app actions (apply, message, save) need an account.
  const {
    data: job,
    isLoading: loading,
    isError: jobFailed,
    refetch: reloadJob,
  } = useQuery({
    queryKey: ["job", jobId],
    queryFn: () => JobsService.getJobById(jobId),
  });

  const { data: existingApplication = null, isLoading: checkingApplication } =
    useQuery({
      queryKey: ["job-application", jobId, currentUser?.id],
      queryFn: () =>
        JobsService.getApplicationByJobAndApplicant(
          jobId,
          currentUser?.id ?? ""
        ),
      enabled: !!currentUser && !!job && job.author_id !== currentUser.id,
    });

  const { data: similarJobs = [] } = useQuery({
    queryKey: ["jobs-similar", job?.category, job?.country, jobId],
    queryFn: async () => {
      const rows = await JobsService.getAllJobs({
        category: job?.category,
        country: job?.country ?? undefined,
        limit: SIMILAR_JOBS_FETCH,
        offset: 0,
      });
      return rows.filter((j) => j.id !== jobId).slice(0, SIMILAR_JOBS_SHOWN);
    },
    enabled: !!job?.category,
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    if (job?.id) {
      trackJobEvent("view", job.id, { job_category: job.category });
    }
  }, [job?.id, job?.category, trackJobEvent]);

  useEffect(() => {
    if (job?.id) {
      rememberJob(job);
    }
  }, [job]);

  const handleApplySuccess = () => {
    setShowApplyDialog(false);
    setJustApplied(true);
    refresh(queryClient, "applications");
  };

  const handleMessage = async () => {
    if (messagingLoading || !job) {
      return;
    }
    setMessagingLoading(true);
    try {
      const data: CreateConversationData = {
        type: "JOB",
        topic_ref_type: "JOB",
        topic_ref_id: job.id,
        participant_ids: [job.author_id],
      };
      const convId = await openOrStartConversation(data);
      if (!convId) {
        throw new Error(
          t("messages.startFailed", "Failed to start conversation")
        );
      }
      await navigate({ to: "/me/messages", search: { convId } });
    } catch (err) {
      console.error("Error starting conversation:", err);
      showError(
        t("messages.startFailed", "Failed to start conversation"),
        t("common.tryAgain")
      );
    } finally {
      setMessagingLoading(false);
    }
  };

  if (loading) {
    return (
      <JobsPageSEO>
        <Shell>
          <div className="flex items-center justify-center py-24">
            <LoadingSpinner />
          </div>
        </Shell>
      </JobsPageSEO>
    );
  }

  if (jobFailed) {
    return (
      <JobsPageSEO>
        <Shell>
          <LoadFailed onRetry={() => void reloadJob()} />
        </Shell>
      </JobsPageSEO>
    );
  }

  if (!job) {
    return (
      <JobsPageSEO>
        <Shell>
          <div className={`${cardClass} mx-auto max-w-xl text-center`}>
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <Briefcase className="h-6 w-6" />
            </div>
            <h1 className="mb-2 font-semibold text-2xl text-foreground">
              {t("jobs.error.gone", "This job is no longer available")}
            </h1>
            <Button asChild size="lg">
              <Link to="/marketplace/jobs">
                {t("jobs.error.backToList", "Browse all jobs")}
              </Link>
            </Button>
          </div>
        </Shell>
      </JobsPageSEO>
    );
  }

  const locale = i18n.language;
  const applyHost = hostOf(job.apply_url);
  const isExpired = isJobExpired(job);
  const isOwner = currentUser?.id === job.author_id;
  const posted = relativeDate(job.created_at, locale);
  const source = sourceName(job.source);
  const pay = getJobPay(job, locale);
  const country = job.country ? countryName(job.country, locale) : "";
  const place = jobPlace(job, locale);
  const guide = job.country ? GUIDE_SLUGS[job.country] : undefined;
  const trackApply = () =>
    trackJobEvent("apply_click", job.id, {
      destination: applyHost ?? "",
      job_category: job.category,
    });
  const facts = [
    job.duration && t(`jobs.durations.${job.duration}`, humanize(job.duration)),
    job.employment_type &&
      t(
        `jobs.employmentTypes.${job.employment_type.toUpperCase()}`,
        humanize(job.employment_type)
      ),
    categoryLabel(t, job.category),
  ].filter(Boolean);
  const hasApplication =
    existingApplication && existingApplication.status !== "WITHDRAWN";

  const messageButton = (
    <Button
      className="h-12 w-full"
      disabled={messagingLoading}
      loading={messagingLoading}
      onClick={() =>
        currentUser ? void handleMessage() : requestAuth({ mode: "login" })
      }
      size="lg"
      type="button"
      variant="outline"
    >
      <MessageCircle className="mr-2 h-4 w-4" />
      {t("jobs.actions.messageAuthor", "Message Author")}
    </Button>
  );
  // A member who sends people elsewhere to apply can still be asked something.
  const messageBesideApply = applyHost && !job.source && !isExpired && (
    <OthersOnly preview={isOwner}>{messageButton}</OthersOnly>
  );

  const renderApplyActions = () => {
    if (isExpired) {
      return (
        <div className="space-y-3">
          <p className="text-muted-foreground text-sm">
            {t("jobs.detail.expired", "This job is no longer open.")}
          </p>
          {!job.source && (
            <OthersOnly preview={isOwner}>{messageButton}</OthersOnly>
          )}
        </div>
      );
    }
    if (applyHost && job.apply_url) {
      return (
        <>
          {isOwner ? (
            <Button className="h-12 w-full text-base" disabled size="lg">
              {t("jobs.actions.applyExternal", "Apply for this job")}
              <ExternalLink className="ml-2 h-4 w-4" />
            </Button>
          ) : (
            <Button asChild className="h-12 w-full text-base" size="lg">
              <a
                href={job.apply_url}
                onClick={trackApply}
                rel="noopener nofollow"
                target="_blank"
              >
                {t("jobs.actions.applyExternal", "Apply for this job")}
                <ExternalLink className="ml-2 h-4 w-4" />
              </a>
            </Button>
          )}
          <p className="mt-2 text-center text-muted-foreground text-xs">
            {t(
              "jobs.actions.applyExternalHint",
              "Opens the original posting on {{host}}",
              { host: applyHost }
            )}
            {source
              ? ` · ${t("jobs.actions.listedVia", "Listed via {{source}}", {
                  source,
                })}`
              : ""}
          </p>
          {messageBesideApply && (
            <div className="mt-3">{messageBesideApply}</div>
          )}
        </>
      );
    }

    if (!currentUser) {
      return (
        <>
          <Button
            className="h-12 w-full text-base"
            onClick={() => requestAuth({ mode: "login" })}
            size="lg"
            type="button"
          >
            <LogIn className="mr-2 h-4 w-4" />
            {t("jobs.actions.signInToApply", "Sign in to apply")}
          </Button>
          <p className="mt-2 text-center text-muted-foreground text-xs">
            {t(
              "jobs.actions.signInToApplyHint",
              "This job was posted by a member. A free account lets you apply and message them."
            )}{" "}
            <button
              className="min-h-11 font-medium text-primary underline underline-offset-2"
              onClick={() => requestAuth({ mode: "register" })}
              type="button"
            >
              {t("jobs.actions.createAccount", "Create an account")}
            </button>
          </p>
        </>
      );
    }

    return (
      <OthersOnly preview={isOwner}>
        <div className="flex flex-col gap-2">
          {justApplied && (
            <output className="block text-center text-sm text-success">
              {t("jobs.application.sent", "Your application has been sent.")}
            </output>
          )}
          {hasApplication ? (
            <Badge
              className="h-12 w-full items-center justify-center text-sm"
              variant={getBadgeVariant(existingApplication.status)}
            >
              {t(
                `listings.offers.status.${existingApplication.status?.toLowerCase() || "pending"}`,
                existingApplication.status || "PENDING"
              )}
            </Badge>
          ) : (
            <Button
              className="h-12 w-full text-base"
              disabled={checkingApplication}
              onClick={() => setShowApplyDialog(true)}
              size="lg"
              type="button"
            >
              <Briefcase className="mr-2 h-4 w-4" />
              {t("jobs.actions.apply", "Apply for Job")}
            </Button>
          )}
          {messageButton}
        </div>
      </OthersOnly>
    );
  };

  /** The one primary action for the bar at the bottom of a phone screen. */
  const renderBarAction = () => {
    if (isExpired) {
      return null;
    }
    const className = "h-12 shrink-0 px-6 text-base";
    if (applyHost && job.apply_url) {
      return isOwner ? (
        <Button className={className} disabled size="lg">
          {t("jobs.detail.apply", "Apply")}
          <ExternalLink aria-hidden="true" className="ml-2 size-4" />
        </Button>
      ) : (
        <Button asChild className={className} size="lg">
          <a
            href={job.apply_url}
            onClick={trackApply}
            rel="noopener nofollow"
            target="_blank"
          >
            {t("jobs.detail.apply", "Apply")}
            <ExternalLink aria-hidden="true" className="ml-2 size-4" />
          </a>
        </Button>
      );
    }
    if (isOwner || hasApplication) {
      return null;
    }
    return (
      <Button
        className={className}
        onClick={() =>
          currentUser
            ? setShowApplyDialog(true)
            : requestAuth({ mode: "login" })
        }
        size="lg"
        type="button"
      >
        {currentUser
          ? t("jobs.detail.apply", "Apply")
          : t("jobs.actions.signInToApply", "Sign in to apply")}
      </Button>
    );
  };
  const barAction = renderBarAction();
  const payText = pay ? payLabel(t, pay) : null;

  return (
    <JobDetailSEO
      company={job.company || undefined}
      description={job.description?.substring(0, 160) || undefined}
      title={job.title}
    >
      <Shell>
        {isOwner && (
          <OwnerBar visible={!isExpired}>
            <Button asChild>
              <Link params={{ id: job.id }} to="/me/jobs/$id">
                {t("common.edit", "Edit")}
              </Link>
            </Button>
          </OwnerBar>
        )}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-6">
          <div className="min-w-0 space-y-4 lg:col-span-2">
            <article className={cardClass}>
              <h1 className="break-words font-semibold text-2xl text-foreground leading-tight tracking-tight sm:text-3xl">
                {job.title}
              </h1>
              {job.company && (
                <p className="mt-2 break-words font-medium text-foreground text-lg">
                  {job.company}
                </p>
              )}
              {isFeatureEnabled("employers") && !job.source && (
                <CheckedJobMark jobId={job.id} />
              )}
              {job.company && isFeatureEnabled("employers") && (
                <EmployerJobLink
                  company={job.company}
                  country={job.country}
                  location={job.location}
                />
              )}
              {place && (
                <p className="mt-1 flex items-center gap-1.5 text-foreground">
                  <MapPin
                    aria-hidden="true"
                    className="size-4 shrink-0 text-muted-foreground"
                  />
                  {place}
                </p>
              )}
              {pay && (
                <div className="mt-3">
                  <p className="font-semibold text-foreground text-lg">
                    {payText}
                  </p>
                  {pay.yearly && (
                    <p className="text-muted-foreground text-sm">
                      {t(
                        "jobs.pay.fromYearly",
                        "Calculated from {{amount}} a year (40 hours a week)",
                        { amount: pay.yearly }
                      )}
                    </p>
                  )}
                </div>
              )}
              <div className="mt-3 empty:hidden">
                <JobPerkBadges job={job} />
              </div>
              <p className="mt-3 text-muted-foreground text-sm">
                {facts.join(" · ")}
              </p>
              <p className="mt-1 text-muted-foreground text-sm">
                {[
                  posted &&
                    t("jobs.details.postedOn", "Posted {{date}}", {
                      date: posted,
                    }),
                  source && t("jobs.card.via", "via {{source}}", { source }),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>

              <SourceCredits jobs={[job]} />

              <div className="mt-4 flex flex-wrap items-center gap-2 border-border border-t pt-3">
                <FavoriteButton
                  className="border border-border"
                  itemId={job.id}
                  itemType="job"
                />
                <ShareButton
                  className="h-11"
                  contentType="job"
                  id={job.id}
                  title={job.title}
                />
              </div>

              {/* Member-posted jobs have more than one action. */}
              {!applyHost && (
                <div className="mt-4 lg:hidden">{renderApplyActions()}</div>
              )}
              {messageBesideApply && (
                <div className="mt-4 lg:hidden">{messageBesideApply}</div>
              )}
            </article>

            <section className={cardClass}>
              <h2 className="mb-3 font-semibold text-foreground text-lg">
                {t("jobs.description.title", "About the job")}
              </h2>
              <JobDescription
                onOpenOriginal={trackApply}
                text={job.description || ""}
                url={applyHost ? job.apply_url : null}
              />
            </section>

            <section className="rounded-xl border border-warning-line bg-warning-soft p-4">
              <p className="flex gap-3 text-sm text-warning">
                <ShieldAlert aria-hidden="true" className="size-5 shrink-0" />
                {t(
                  "jobs.detail.safety",
                  "Never pay to get a job, and don't send money or copies of your ID before you know who the employer is."
                )}
              </p>
              <ReportButton id={job.id} type="job" />
            </section>

            {job.latitude != null && job.longitude != null && (
              <section className={cardClass}>
                <h2 className="mb-3 font-semibold text-foreground text-lg">
                  {t("jobs.details.whereTitle", "Where it is")}
                </h2>
                <Suspense
                  fallback={
                    <div className="h-[320px] animate-pulse rounded-xl bg-muted" />
                  }
                >
                  <LocationsMap
                    height="320px"
                    locations={[
                      {
                        cityName: job.location || "",
                        countryName: "",
                        latitude: job.latitude,
                        longitude: job.longitude,
                        isPrimary: true,
                      },
                    ]}
                  />
                </Suspense>
              </section>
            )}

            {guide && (
              <a
                className={`${cardClass} flex min-h-11 items-center gap-3 font-semibold text-primary hover:border-primary-line`}
                href={guideHref(guide)}
              >
                <BookOpen aria-hidden="true" className="size-5 shrink-0" />
                {t("jobs.detail.guide", "Working holiday guide: {{country}}", {
                  country,
                })}
              </a>
            )}
          </div>

          <aside className="hidden lg:block">
            <div className={`${cardClass} sticky top-24`}>
              <h2 className="mb-3 font-semibold text-foreground text-lg">
                {t("jobs.actions.interested", "Interested?")}
              </h2>
              {renderApplyActions()}
            </div>
          </aside>
        </div>

        <div className="mt-8 empty:hidden">
          <AdSlot category={job.category} country={job.country} place="jobs" />
        </div>

        {similarJobs.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-3 font-semibold text-foreground text-lg">
              {t("jobs.detail.more", "More jobs like this")}
            </h2>
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {similarJobs.map((similar) => (
                <JobCard job={similar} key={similar.id} />
              ))}
            </div>
            <SourceCredits jobs={similarJobs} />
          </section>
        )}

        {barAction && (
          <div
            className="fixed inset-x-0 bottom-[calc(var(--bottom-nav-height)+env(safe-area-inset-bottom))] z-40 border-border border-t bg-card px-4 py-2 lg:hidden"
            data-apply-bar=""
          >
            <div className="mx-auto flex max-w-xl items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold text-foreground text-sm">
                  {payText ?? job.title}
                </p>
                <p className="truncate text-muted-foreground text-xs">
                  {applyHost
                    ? t(
                        "jobs.actions.applyExternalHint",
                        "Opens the original posting on {{host}}",
                        { host: applyHost }
                      )
                    : job.company}
                </p>
              </div>
              {barAction}
            </div>
          </div>
        )}

        {/* Apply dialog (member-posted jobs) */}
        <Dialog onOpenChange={setShowApplyDialog} open={showApplyDialog}>
          <DialogContent
            aria-describedby={undefined}
            className="sm:max-w-[600px]"
          >
            <DialogHeader>
              <DialogTitle>
                {t("jobs.apply.title", "Apply for Job")}
              </DialogTitle>
            </DialogHeader>
            <ApplyJobForm
              jobId={jobId}
              onCancel={() => setShowApplyDialog(false)}
              onSuccess={handleApplySuccess}
            />
          </DialogContent>
        </Dialog>
      </Shell>
    </JobDetailSEO>
  );
};

export default JobDetailPage;
