import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "@tanstack/react-router";
import dayjs from "dayjs";
import {
  ArrowLeft,
  Briefcase,
  CalendarDays,
  Clock,
  ExternalLink,
  Home,
  LogIn,
  MapPin,
  MessageCircle,
  Tag,
  Wallet,
} from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ErrorMessage } from "@/components/common/error-message";
import { FavoriteButton } from "@/components/common/favorite-button";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { PriceWithFrequency } from "@/components/common/price-display";
import { ShareButton } from "@/components/common/share-button";
import { ApplyJobForm } from "@/components/forms/jobs/apply-job-form";
import { JobCard } from "@/components/jobs/job-card";
import { JobDetailSEO, JobsPageSEO } from "@/components/seo/seo-wrapper";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/contexts/auth/auth-context";
import { useMessages } from "@/contexts/messages/messages-context";
import { useAnalytics } from "@/hooks/use-analytics";
import { JobsService } from "@/services/jobs/jobs-service";
import type { CreateConversationData } from "@/types/messages";
import type { CurrencyCode } from "@/utils/currency";

type BadgeVariant = "default" | "destructive" | "secondary";

const HTTP_URL = /^https?:\/\//i;
const WWW_PREFIX = /^www\./;
const PARAGRAPH_BREAK = /\n\s*\n/;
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

/** "full_time" -> "Full time"; used when a value has no translation. */
function humanize(value: string): string {
  const text = value.replace(/_/g, " ").toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function openAuthDialog(kind: "login" | "register"): void {
  const button = document.querySelector(`[data-auth="${kind}"]`);
  if (button instanceof HTMLElement) {
    button.click();
  }
}

const LocationsMap = lazy(() =>
  import("@/components/maps/locations-map").then((m) => ({
    default: m.LocationsMap,
  }))
);

const cardClass =
  "rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm sm:p-6";

const Shell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { t } = useTranslation();
  return (
    <div className="min-h-screen bg-page-wash pt-6 pb-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Link
          className="mb-4 inline-flex min-h-11 items-center gap-1.5 font-medium text-slate-600 text-sm hover:text-primary-800"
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

const Fact: React.FC<{
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}> = ({ icon, label, children }) => (
  <div className="flex items-start gap-3">
    <div className="mt-0.5 hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-800 sm:flex">
      {icon}
    </div>
    <div className="min-w-0">
      <div className="text-slate-500 text-xs uppercase tracking-wide">
        {label}
      </div>
      <div className="font-medium text-slate-900">{children}</div>
    </div>
  </div>
);

const JobDetailPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { currentUser } = useAuth();
  const { openOrStartConversation } = useMessages();
  const { trackJobEvent } = useAnalytics();
  const { jobId } = useParams({ from: "/marketplace/jobs/$jobId" });
  const navigate = useNavigate();
  const [showApplyDialog, setShowApplyDialog] = useState(false);
  const [messagingLoading, setMessagingLoading] = useState(false);
  const [messageError, setMessageError] = useState<string | null>(null);
  const [justApplied, setJustApplied] = useState(false);
  const queryClient = useQueryClient();

  // Job details are public: anyone can read a posting and follow it to the
  // employer. Only in-app actions (apply, message, save) need an account.
  const {
    data: job,
    isLoading: loading,
    error: jobQueryError,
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
    queryKey: ["jobs-similar", job?.category, jobId],
    queryFn: async () => {
      const rows = await JobsService.getAllJobs({
        category: job?.category,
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

  const handleApplySuccess = () => {
    setShowApplyDialog(false);
    setJustApplied(true);
    void queryClient.invalidateQueries({
      queryKey: ["job-application", jobId, currentUser?.id],
    });
  };

  const handleMessage = async () => {
    if (messagingLoading || !job) {
      return;
    }
    setMessagingLoading(true);
    setMessageError(null);
    try {
      const data: CreateConversationData = {
        type: "JOB",
        topic_ref_type: "JOB",
        topic_ref_id: job.id,
        participant_ids: [job.author_id],
      };
      const convId = await openOrStartConversation(data);
      if (!convId) {
        throw new Error("Failed to create conversation - no ID returned");
      }
      await navigate({ to: "/me/messages", search: { convId } });
    } catch (err) {
      console.error("Error starting conversation:", err);
      const message =
        err instanceof Error ? err.message : "Failed to start conversation";
      setMessageError(`${t("common.error")}: ${message}`);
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

  if (jobQueryError || !job) {
    return (
      <JobsPageSEO>
        <Shell>
          <div className={`${cardClass} mx-auto max-w-xl text-center`}>
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
              <Briefcase className="h-6 w-6" />
            </div>
            <h1 className="mb-2 font-bold text-2xl text-slate-900">
              {t("jobs.error.gone", "This job is no longer available")}
            </h1>
            <p className="mb-6 text-slate-600">
              {t(
                "jobs.error.goneHint",
                "It has probably been filled or has expired. There are plenty of other openings."
              )}
            </p>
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

  const applyHost = hostOf(job.apply_url);
  const isOwner = currentUser?.id === job.author_id;
  const postedOn = job.created_at
    ? dayjs(job.created_at).format("D MMM YYYY")
    : null;
  const paragraphs = (job.description || "")
    .split(PARAGRAPH_BREAK)
    .map((p) => p.trim())
    .filter(Boolean);

  const renderApplyActions = () => {
    if (applyHost && job.apply_url) {
      return (
        <>
          <Button asChild className="h-12 w-full text-base" size="lg">
            <a
              href={job.apply_url}
              onClick={() =>
                trackJobEvent("apply_click", job.id, {
                  destination: applyHost,
                  job_category: job.category,
                })
              }
              rel="noopener nofollow"
              target="_blank"
            >
              {t("jobs.actions.applyExternal", "Apply for this job")}
              <ExternalLink className="ml-2 h-4 w-4" />
            </a>
          </Button>
          <p className="mt-2 text-center text-slate-500 text-xs">
            {t(
              "jobs.actions.applyExternalHint",
              "Opens the original posting on {{host}}",
              { host: applyHost }
            )}
            {job.source
              ? ` · ${t("jobs.actions.listedVia", "Listed via {{source}}", {
                  source: job.source,
                })}`
              : ""}
          </p>
        </>
      );
    }

    if (isOwner) {
      return (
        <p className="text-slate-600 text-sm">
          {t("jobs.actions.ownJob", "This is your job posting.")}
        </p>
      );
    }

    if (!currentUser) {
      return (
        <>
          <Button
            className="h-12 w-full text-base"
            onClick={() => openAuthDialog("login")}
            size="lg"
            type="button"
          >
            <LogIn className="mr-2 h-4 w-4" />
            {t("jobs.actions.signInToApply", "Sign in to apply")}
          </Button>
          <p className="mt-2 text-center text-slate-500 text-xs">
            {t(
              "jobs.actions.signInToApplyHint",
              "This job was posted by a member. A free account lets you apply and message them."
            )}{" "}
            <button
              className="font-medium text-primary-700 underline-offset-2 hover:underline"
              onClick={() => openAuthDialog("register")}
              type="button"
            >
              {t("jobs.actions.createAccount", "Create an account")}
            </button>
          </p>
        </>
      );
    }

    return (
      <div className="flex flex-col gap-2">
        {justApplied && (
          <output className="block text-center text-green-700 text-sm">
            {t("jobs.application.sent", "Your application has been sent.")}
          </output>
        )}
        {existingApplication && existingApplication.status !== "WITHDRAWN" ? (
          <Badge
            className="h-12 w-full items-center justify-center text-sm"
            variant={getBadgeVariant(existingApplication.status)}
          >
            {t(
              `jobs.application.status.${existingApplication.status?.toLowerCase() || "pending"}`,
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
        <Button
          className="h-12 w-full"
          disabled={messagingLoading}
          loading={messagingLoading}
          onClick={handleMessage}
          size="lg"
          type="button"
          variant="outline"
        >
          <MessageCircle className="mr-2 h-4 w-4" />
          {t("jobs.actions.messageAuthor", "Message Author")}
        </Button>
        {messageError && <ErrorMessage message={messageError} />}
      </div>
    );
  };

  return (
    <JobDetailSEO
      company={job.company || undefined}
      datePosted={job.created_at?.split("T")[0] || undefined}
      description={job.description?.substring(0, 160) || undefined}
      employmentType={job.employment_type || undefined}
      location={job.location || undefined}
      salaryAmount={job.salary_amount ?? undefined}
      salaryCurrency={job.salary_currency || undefined}
      salaryFrequency={job.salary_frequency || undefined}
      title={job.title}
      validThrough={job.valid_until || undefined}
    >
      <Shell>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            {/* Header */}
            <article className={cardClass}>
              <div className="mb-4 flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary-900 font-semibold text-lg text-white">
                    {job.company?.charAt(0)?.toUpperCase() || "?"}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate font-medium text-slate-700">
                      {job.company}
                    </div>
                    {postedOn && (
                      <div className="text-slate-500 text-sm">
                        {t("jobs.details.postedOn", "Posted {{date}}", {
                          date: postedOn,
                        })}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <FavoriteButton itemId={job.id} itemType="job" />
                  <ShareButton
                    contentType="job"
                    id={job.id}
                    title={job.title}
                  />
                </div>
              </div>

              <h1 className="mb-3 font-bold text-2xl text-slate-900 leading-tight tracking-tight sm:text-3xl">
                {job.title}
              </h1>

              <div className="mb-5 flex flex-wrap items-center gap-2">
                <Badge className="text-xs" variant="secondary">
                  {t(
                    `jobs.filters.categories.${job.category}`,
                    humanize(job.category)
                  )}
                </Badge>
                {job.accommodation && (
                  <Badge className="text-xs" variant="outline">
                    <Home className="mr-1 h-3 w-3" />
                    {t("jobs.badges.accommodation", "Accommodation")}
                  </Badge>
                )}
                {job.tags?.includes("urgent") && (
                  <Badge className="text-xs" variant="destructive">
                    {t("jobs.badges.urgent", "Urgent")}
                  </Badge>
                )}
              </div>

              <div className="grid grid-cols-2 gap-x-3 gap-y-4">
                <Fact
                  icon={<MapPin className="h-4 w-4" />}
                  label={t("jobs.details.location", "Location")}
                >
                  {job.location || "—"}
                </Fact>
                <Fact
                  icon={<Wallet className="h-4 w-4" />}
                  label={t("jobs.details.salary", "Pay")}
                >
                  {job.salary_amount && job.salary_currency ? (
                    <PriceWithFrequency
                      amount={job.salary_amount}
                      currency={job.salary_currency as CurrencyCode}
                      frequency={job.salary_frequency || undefined}
                      locale={i18n.language}
                    />
                  ) : (
                    t("jobs.details.salaryNotSpecified", "Not specified")
                  )}
                </Fact>
                <Fact
                  icon={<Clock className="h-4 w-4" />}
                  label={t("jobs.details.duration", "Duration")}
                >
                  {job.duration
                    ? t(`jobs.durations.${job.duration}`, job.duration)
                    : "—"}
                </Fact>
                <Fact
                  icon={<Tag className="h-4 w-4" />}
                  label={t("jobs.details.type", "Type")}
                >
                  {job.employment_type
                    ? t(
                        `jobs.employmentTypes.${job.employment_type.toUpperCase()}`,
                        humanize(job.employment_type)
                      )
                    : "—"}
                </Fact>
              </div>

              {/* On phones the apply action sits right under the facts. */}
              <div className="mt-6 lg:hidden">{renderApplyActions()}</div>
            </article>

            {/* Description */}
            <section className={cardClass}>
              <h2 className="mb-3 font-bold text-slate-900 text-xl">
                {t("jobs.description.title", "About the job")}
              </h2>
              <div className="space-y-4 text-slate-700 leading-relaxed">
                {paragraphs.length > 0 ? (
                  paragraphs.map((p) => (
                    <p className="whitespace-pre-wrap" key={p.slice(0, 48)}>
                      {p}
                    </p>
                  ))
                ) : (
                  <p className="text-slate-500">
                    {t(
                      "jobs.description.empty",
                      "No description was provided."
                    )}
                  </p>
                )}
              </div>
              {applyHost && (
                <p className="mt-4 border-slate-100 border-t pt-4 text-slate-500 text-sm">
                  {t(
                    "jobs.description.sourceNote",
                    "This is a summary. The full description and application form are on {{host}}.",
                    { host: applyHost }
                  )}
                </p>
              )}
            </section>

            {/* Map */}
            {job.latitude != null && job.longitude != null && (
              <section className={cardClass}>
                <h2 className="mb-3 font-bold text-slate-900 text-xl">
                  {t("jobs.details.whereTitle", "Where it is")}
                </h2>
                <Suspense
                  fallback={
                    <div className="flex h-[320px] items-center justify-center rounded-xl bg-slate-100">
                      <p className="text-slate-500 text-sm">
                        {t("common.loading", "Loading…")}
                      </p>
                    </div>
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
          </div>

          {/* Sidebar */}
          <aside className="space-y-6">
            <div className={`${cardClass} hidden lg:sticky lg:top-24 lg:block`}>
              <h2 className="mb-1 font-bold text-lg text-slate-900">
                {t("jobs.actions.interested", "Interested?")}
              </h2>
              <p className="mb-4 text-slate-600 text-sm">
                {job.company}
                {job.location ? ` · ${job.location}` : ""}
              </p>
              {renderApplyActions()}
              {postedOn && (
                <div className="mt-4 flex items-center gap-2 border-slate-100 border-t pt-4 text-slate-500 text-sm">
                  <CalendarDays className="h-4 w-4" />
                  {t("jobs.details.postedOn", "Posted {{date}}", {
                    date: postedOn,
                  })}
                </div>
              )}
            </div>
          </aside>
        </div>

        {/* Similar jobs */}
        {similarJobs.length > 0 && (
          <section className="mt-10">
            <h2 className="mb-4 font-bold text-slate-900 text-xl">
              {t("jobs.similar.title", "Similar jobs")}
            </h2>
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {similarJobs.map((similar) => (
                <JobCard job={similar} key={similar.id} />
              ))}
            </div>
          </section>
        )}

        {/* Apply dialog (member-posted jobs) */}
        <Dialog onOpenChange={setShowApplyDialog} open={showApplyDialog}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>
                {t("jobs.apply.title", "Apply for Job")}
              </DialogTitle>
              <DialogDescription>
                {t(
                  "jobs.apply.description",
                  "Submit your application for this position. Make sure to provide a detailed cover letter."
                )}
              </DialogDescription>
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
