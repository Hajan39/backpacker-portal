import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "@tanstack/react-router";
import { Briefcase } from "lucide-react";
import { lazy, Suspense, useState } from "react";
import { useTranslation } from "react-i18next";
import GuestRestrictionBanner from "@/components/common/guest-restriction-banner";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { PageLayout } from "@/components/common/page-layout";
import { PriceWithFrequency } from "@/components/common/price-display";
import { ShareButton } from "@/components/common/share-button";
import { ApplyJobForm } from "@/components/forms/jobs/apply-job-form";
import { JobDetailSEO, JobsPageSEO } from "@/components/seo/seo-wrapper";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/contexts/auth/auth-context";
import { useMessages } from "@/contexts/messages/messages-context";
import { JobsService } from "@/services/jobs/jobs-service";
import { MessagesService } from "@/services/messages/messages-service";
import { UserService } from "@/services/user/user-service";
import type { CreateConversationData } from "@/types/messages";
import { canInteract } from "@/utils/auth-utils";
import type { CurrencyCode } from "@/utils/currency";

type BadgeVariant = "default" | "destructive" | "secondary";

function getBadgeVariant(status: string | null): BadgeVariant {
  if (status === "ACCEPTED") {
    return "default";
  }
  if (status === "REJECTED") {
    return "destructive";
  }
  return "secondary";
}

const LocationsMap = lazy(() =>
  import("@/components/maps/locations-map").then((m) => ({
    default: m.LocationsMap,
  }))
);

const JobDetailPage: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const { openOrStartConversation } = useMessages();
  const { jobId } = useParams({ from: "/marketplace/jobs/$jobId" });
  const navigate = useNavigate();
  const [showApplyDialog, setShowApplyDialog] = useState(false);
  const [messagingLoading, setMessagingLoading] = useState(false);

  // Check if user can access job details
  const canAccess = canInteract(currentUser);

  const {
    data: job,
    isLoading: loading,
    error: jobQueryError,
  } = useQuery({
    queryKey: ["job", jobId],
    queryFn: () => JobsService.getJobById(jobId),
  });
  let error: string | null = null;
  if (jobQueryError) {
    error =
      jobQueryError instanceof Error
        ? jobQueryError.message
        : t("jobs.error.loadFailed");
  }

  const { data: authorProfile = null } = useQuery({
    queryKey: ["profile", job?.author_id],
    queryFn: () => UserService.getProfile(job!.author_id),
    enabled: !!job?.author_id,
  });

  const { data: existingApplication = null, isLoading: checkingApplication } =
    useQuery({
      queryKey: ["job-application", jobId, currentUser?.id],
      queryFn: () =>
        JobsService.getApplicationByJobAndApplicant(jobId, currentUser!.id),
      enabled: !!currentUser && !!job && job.author_id !== currentUser.id,
    });

  const handleApplySuccess = () => {
    setShowApplyDialog(false);
    // Reload to show updated application status
    window.location.reload();
  };

  // Show restriction banner for unauthenticated users
  if (!canAccess) {
    return (
      <JobsPageSEO>
        <PageLayout
          description={t("jobs.seo.description")}
          title={t("jobs.seo.title")}
        >
          <GuestRestrictionBanner
            actionType="both"
            message={t("jobs.restriction.message")}
            title={t("jobs.restriction.title")}
          />
        </PageLayout>
      </JobsPageSEO>
    );
  }

  if (loading) {
    return (
      <JobsPageSEO>
        <PageLayout
          description={t("jobs.seo.description")}
          title={t("jobs.seo.title")}
        >
          <div className="flex items-center justify-center py-12">
            <LoadingSpinner />
          </div>
        </PageLayout>
      </JobsPageSEO>
    );
  }

  if (error || !job) {
    return (
      <JobsPageSEO>
        <PageLayout
          description={t("jobs.seo.description")}
          title={t("jobs.seo.title")}
        >
          <div className="mx-auto max-w-2xl text-center">
            <div className="mb-6 text-red-500">
              <svg
                className="mx-auto h-16 w-16"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <title>Error icon</title>
                <path
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                />
              </svg>
            </div>
            <h2 className="mb-4 font-bold text-2xl text-gray-900">
              {t("jobs.error.title")}
            </h2>
            <p className="mb-6 text-gray-600">
              {error || t("jobs.error.notFound")}
            </p>
            <Button asChild>
              <Link to="/marketplace/jobs">{t("jobs.error.backToList")}</Link>
            </Button>
          </div>
        </PageLayout>
      </JobsPageSEO>
    );
  }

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
      <PageLayout
        description={job.description || t("jobs.seo.description")}
        title={job.title}
      >
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          {/* Mobile Sticky Action Buttons */}
          <div className="fixed right-4 bottom-4 left-4 z-50 md:hidden">
            <div className="flex flex-wrap gap-3 rounded-lg border bg-white p-4 shadow-lg">
              {currentUser && currentUser.id !== job.author_id && (
                <>
                  {existingApplication ? (
                    <div className="flex-1">
                      <Badge
                        className="h-12 w-full items-center justify-center text-sm"
                        variant={getBadgeVariant(existingApplication.status)}
                      >
                        {t(
                          `jobs.application.status.${existingApplication.status?.toLowerCase() || "pending"}`,
                          existingApplication.status || "PENDING"
                        )}
                      </Badge>
                    </div>
                  ) : (
                    <Button
                      className="h-12 flex-1 font-medium text-sm"
                      disabled={checkingApplication}
                      onClick={() => setShowApplyDialog(true)}
                      size="lg"
                      type="button"
                      variant="default"
                    >
                      <Briefcase className="mr-2 h-4 w-4" />
                      {t("jobs.actions.apply", "Apply for Job")}
                    </Button>
                  )}
                  <Button
                    className="h-12 flex-1 font-medium text-sm"
                    disabled={messagingLoading}
                    loading={messagingLoading}
                    onClick={async () => {
                      if (messagingLoading) {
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
                            "Failed to create conversation - no ID returned"
                          );
                        }

                        await navigate({
                          to: "/me/messages",
                          search: { convId },
                        });
                      } catch (err) {
                        console.error("Error starting conversation:", err);
                        const errorMessage =
                          err instanceof Error
                            ? err.message
                            : "Failed to start conversation";
                        // biome-ignore lint/suspicious/noAlert: simple error feedback
                        alert(`${t("common.error")}: ${errorMessage}`);
                      } finally {
                        setMessagingLoading(false);
                      }
                    }}
                    size="lg"
                    type="button"
                    variant="secondary"
                  >
                    {t("jobs.actions.messageAuthor", "Message Author")}
                  </Button>
                </>
              )}
              <Button
                asChild
                className="h-12 flex-1 font-medium text-sm"
                size="lg"
                variant="outline"
              >
                <Link to="/marketplace/jobs">
                  {t("jobs.actions.backToList")}
                </Link>
              </Button>
            </div>
          </div>

          {/* Job Header */}
          <div className="mb-6 rounded-lg bg-white p-4 pb-24 shadow-sm sm:mb-8 sm:p-6 md:pb-6">
            <div className="mb-3 flex flex-wrap items-center gap-2 sm:mb-4">
              <Badge className="text-xs" variant="secondary">
                {job.category}
              </Badge>
              {job.accommodation && (
                <Badge className="text-xs" variant="outline">
                  {t("jobs.badges.accommodation")}
                </Badge>
              )}
              {job.tags?.includes("urgent") && (
                <Badge className="text-xs" variant="destructive">
                  {t("jobs.badges.urgent")}
                </Badge>
              )}
            </div>
            <div className="mb-3 flex items-start justify-between sm:mb-4">
              <h1 className="min-w-0 flex-1 font-bold text-2xl text-gray-900 leading-tight sm:text-3xl">
                {job.title}
              </h1>
              <ShareButton
                className="ml-4 shrink-0"
                contentType="job"
                id={job.id}
                title={job.title}
              />
            </div>
            <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
              <div>
                <div className="mb-1 font-medium text-gray-700 text-sm">
                  {t("jobs.details.location")}
                </div>
                <div className="text-gray-900">{job.location}</div>
              </div>
              <div>
                <div className="mb-1 font-medium text-gray-700 text-sm">
                  {t("jobs.details.salary")}
                </div>
                <div className="text-gray-900">
                  {job.salary_amount && job.salary_currency ? (
                    <PriceWithFrequency
                      amount={job.salary_amount}
                      currency={job.salary_currency as CurrencyCode}
                      frequency={job.salary_frequency || undefined}
                      locale="cs-CZ"
                    />
                  ) : (
                    job.salary || t("jobs.details.salaryNotSpecified")
                  )}
                </div>
              </div>
              <div>
                <div className="mb-1 font-medium text-gray-700 text-sm">
                  {t("jobs.details.duration")}
                </div>
                <div className="text-gray-900">{job.duration}</div>
              </div>
              <div>
                <div className="mb-1 font-medium text-gray-700 text-sm">
                  {t("jobs.details.type")}
                </div>
                <div className="text-gray-900">
                  {job.employment_type
                    ? t(
                        `jobs.employmentTypes.${job.employment_type}`,
                        job.employment_type
                      )
                    : "—"}
                </div>
              </div>
            </div>
          </div>

          {/* Location map */}
          {job.latitude != null && job.longitude != null && (
            <Card className="mb-6 sm:mb-8">
              <CardHeader className="pb-3 sm:pb-6">
                <CardTitle className="text-lg sm:text-xl">
                  {t("jobs.details.location", "Location")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Suspense
                  fallback={
                    <div className="flex h-[360px] items-center justify-center rounded-lg border bg-muted/50">
                      <p className="text-muted-foreground text-sm">
                        {t("common.loading", "Loading…")}
                      </p>
                    </div>
                  }
                >
                  <LocationsMap
                    height="360px"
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
              </CardContent>
            </Card>
          )}

          {/* Job Description */}
          <Card className="mb-6 sm:mb-8">
            <CardHeader className="pb-3 sm:pb-6">
              <CardTitle className="text-lg sm:text-xl">
                {t("jobs.description.title")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="prose max-w-none">
                <p className="whitespace-pre-wrap text-gray-700 text-sm leading-relaxed sm:text-base">
                  {job.description}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Contact Information */}
          <Card className="mb-6 sm:mb-8">
            <CardHeader className="pb-3 sm:pb-6">
              <CardTitle className="text-lg sm:text-xl">
                {t("jobs.contact.title")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
                <div>
                  <div className="mb-1 font-medium text-gray-700 text-sm">
                    {t("jobs.contact.employer")}
                  </div>
                  <div className="text-gray-900">{job.company}</div>
                </div>
                <div>
                  <div className="mb-1 font-medium text-gray-700 text-sm">
                    {t("jobs.contact.author")}
                  </div>
                  <div className="text-gray-900">
                    {authorProfile?.display_name ||
                      authorProfile?.email ||
                      job.author_id}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons - Desktop Only */}
          <div className="relative z-10 hidden flex-wrap gap-4 md:flex">
            {currentUser && currentUser.id !== job.author_id && (
              <>
                {existingApplication ? (
                  <Badge
                    className="h-10 px-4 text-sm"
                    variant={getBadgeVariant(existingApplication.status)}
                  >
                    {t(
                      `jobs.application.status.${existingApplication.status?.toLowerCase() || "pending"}`,
                      existingApplication.status || "PENDING"
                    )}
                  </Badge>
                ) : (
                  <Button
                    disabled={checkingApplication}
                    onClick={() => setShowApplyDialog(true)}
                    size="lg"
                    type="button"
                    variant="default"
                  >
                    <Briefcase className="mr-2 h-4 w-4" />
                    {t("jobs.actions.apply", "Apply for Job")}
                  </Button>
                )}
                <Button
                  disabled={messagingLoading}
                  loading={messagingLoading}
                  onClick={async () => {
                    if (messagingLoading) {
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

                      const conv =
                        await MessagesService.getOrCreateConversation(
                          data,
                          currentUser
                        );

                      if (!conv?.id) {
                        throw new Error(
                          "Failed to create conversation - no ID returned"
                        );
                      }

                      await navigate({
                        to: "/me/messages",
                        search: { convId: conv.id },
                      });
                    } catch (err) {
                      console.error("Error starting conversation:", err);
                      const errorMessage =
                        err instanceof Error
                          ? err.message
                          : "Failed to start conversation";
                      // biome-ignore lint/suspicious/noAlert: simple error feedback
                      alert(`${t("common.error")}: ${errorMessage}`);
                    } finally {
                      setMessagingLoading(false);
                    }
                  }}
                  size="lg"
                  type="button"
                  variant="secondary"
                >
                  {t("jobs.actions.messageAuthor", "Message Author")}
                </Button>
              </>
            )}
            <Button asChild size="lg" variant="outline">
              <Link to="/marketplace/jobs">{t("jobs.actions.backToList")}</Link>
            </Button>
          </div>

          {/* Mobile Bottom Spacing */}
          <div className="h-20 md:hidden" />
        </div>

        {/* Apply Dialog */}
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
      </PageLayout>
    </JobDetailSEO>
  );
};

export default JobDetailPage;
