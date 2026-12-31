import { useAuth } from "@contexts/auth/auth-context";
import { useUser } from "@contexts/user/user-context";
import {
  DEFAULT_VALIDITY_DAYS,
  JobsService,
} from "@services/jobs/jobs-service";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { Briefcase, Eye, Trash2 } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { useBoostOffer } from "@/components/boost/use-boost-offer";
import {
  CardArrow,
  cardLinkClass,
  clickableCardClass,
} from "@/components/common/clickable-card";
import { ErrorMessage } from "@/components/common/error-message";
import { MyItemsPageLayout } from "@/components/common/my-items-page-layout";
import { MyJobsPageSEO } from "@/components/seo/seo-wrapper";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useJobChanges } from "@/hooks/use-job-changes";
import { cn } from "@/lib/utils";
import { isFeatureEnabled, jobPromotionOffered } from "@/settings/features";
import type { Job } from "@/types/jobs";
import { formatDate } from "@/utils/format-date";
import { isJobExpired } from "@/utils/job-expiry";

const MyJobsPage: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser, isSessionReady } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { profile } = useUser();
  const { deleteJob } = useJobChanges();
  const [jobToDelete, setJobToDelete] = useState<Job | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (isSessionReady && !currentUser) {
      navigate({ to: "/" });
    }
  }, [currentUser, isSessionReady, navigate]);

  const {
    data: jobs = [],
    isLoading: loading,
    isError,
    refetch,
  } = useQuery<Job[], Error>({
    queryKey: ["my-jobs", currentUser?.id],
    queryFn: () => JobsService.getMyJobs(currentUser!),
    enabled: isSessionReady && !!currentUser,
  });

  // Bought here once Stripe is set up, before that by writing to us.
  const { offer } = useBoostOffer("job", !!currentUser);

  const extend = useMutation({
    mutationFn: JobsService.extendJob,
    onSuccess: () => {
      toast.success(t("jobs.my.extended"));
      queryClient.invalidateQueries({ queryKey: ["my-jobs"] });
    },
    onError: () => toast.error(t("jobs.my.extendFailed")),
  });

  if (!currentUser) {
    return null;
  }

  const confirmDelete = async () => {
    if (!jobToDelete) {
      return;
    }
    setDeleteError(null);
    try {
      await deleteJob(jobToDelete.id, currentUser, profile);
    } catch (err) {
      console.error("Failed to delete job:", err);
      setDeleteError(
        t(
          "jobs.errors.deleteFailed",
          "Could not delete the job posting. Please try again."
        )
      );
    }
  };

  return (
    <MyJobsPageSEO>
      <MyItemsPageLayout
        createLabel={t("jobs.create.new", "Create Offer")}
        emptyIcon={Briefcase}
        emptyTitle={t("jobs.my.emptyTitle", "No job offers")}
        error={isError ? t("error.loadFailed") : null}
        heroBadge={t("jobs.my.badge", "Your Dashboard")}
        isEmpty={jobs.length === 0}
        isLoading={loading}
        onCreateClick={() => navigate({ to: "/me/jobs/create" })}
        onRetry={() => refetch()}
        title={t("jobs.my.title", "My Job Offers")}
      >
        {deleteError && <ErrorMessage className="mb-4" message={deleteError} />}
        {isFeatureEnabled("employers") && (
          <Link
            className="mb-4 inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-2"
            to="/me/employer"
          >
            {t("jobs.my.actForBusiness")}
          </Link>
        )}
        {jobPromotionOffered && !offer && jobs.length > 0 && (
          <p className="mb-4 text-foreground">
            {t("jobs.promoted.offer")}{" "}
            <Link
              className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-2"
              to="/info/contact"
            >
              {t("jobs.promoted.ask")}
            </Link>
          </p>
        )}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {jobs.map((job) => (
            <Card
              className={cn("gap-0 px-4 sm:px-6", clickableCardClass)}
              data-testid="my-job"
              key={job.id}
            >
              <div className="mb-1 flex items-start justify-between gap-2">
                <h2 className="wrap-anywhere font-semibold text-lg">
                  <Link
                    className={cardLinkClass}
                    params={{ jobId: job.id }}
                    to="/marketplace/jobs/$jobId"
                  >
                    {job.title}
                  </Link>
                </h2>
                <CardArrow />
              </div>
              <div className="text-muted-foreground text-sm">
                {[job.company, job.location].filter(Boolean).join(" · ")}
              </div>
              {job.valid_until && (
                <p
                  className={`mt-2 text-sm ${isJobExpired(job) ? "font-medium text-warning" : "text-muted-foreground"}`}
                >
                  {isJobExpired(job)
                    ? t("jobs.my.expired", {
                        date: formatDate(job.valid_until),
                      })
                    : t("jobs.my.validUntil", {
                        date: formatDate(job.valid_until),
                      })}
                </p>
              )}
              <div className="relative z-10 mt-3 flex flex-wrap gap-2">
                <Button asChild className="flex-1" variant="outline">
                  <Link params={{ id: job.id }} to="/me/jobs/$id">
                    {t("common.edit", "Edit")}
                  </Link>
                </Button>
                {offer && !isJobExpired(job) && (
                  <Button asChild variant="outline">
                    <Link params={{ id: job.id }} to="/me/boost/job/$id">
                      {t("jobs.promoted.buy")}
                    </Link>
                  </Button>
                )}
                {job.valid_until && (
                  <Button
                    disabled={extend.isPending}
                    onClick={() => extend.mutate(job.id)}
                    type="button"
                    variant="outline"
                  >
                    {t("jobs.my.extend", { days: DEFAULT_VALIDITY_DAYS })}
                  </Button>
                )}
                <Button asChild size="icon" variant="outline">
                  <Link
                    aria-label={`${t("owner.view")}: ${job.title}`}
                    params={{ jobId: job.id }}
                    title={t("owner.view")}
                    to="/marketplace/jobs/$jobId"
                  >
                    <Eye aria-hidden="true" className="size-5" />
                  </Link>
                </Button>
                <Button
                  aria-label={t("common.delete", "Delete")}
                  className="text-danger hover:bg-danger-soft hover:text-danger"
                  onClick={() => setJobToDelete(job)}
                  size="icon"
                  title={t("common.delete", "Delete")}
                  type="button"
                  variant="ghost"
                >
                  <Trash2 aria-hidden="true" className="size-5" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </MyItemsPageLayout>

      <ConfirmDialog
        confirmLabel={t("common.delete", "Delete")}
        description={t(
          "jobs.my.deleteConfirmDesc",
          "Delete “{{title}}”? This action cannot be undone.",
          { title: jobToDelete?.title ?? "" }
        )}
        onConfirm={confirmDelete}
        onOpenChange={(open) => {
          if (!open) {
            setJobToDelete(null);
          }
        }}
        open={jobToDelete !== null}
        title={t("jobs.my.deleteConfirm", "Delete job offer")}
        variant="destructive"
      />
    </MyJobsPageSEO>
  );
};

export default MyJobsPage;
