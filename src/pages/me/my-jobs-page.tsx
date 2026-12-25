import { useAuth } from "@contexts/auth/auth-context";
import { useJobs } from "@contexts/jobs/jobs-context";
import { useUser } from "@contexts/user/user-context";
import {
  DEFAULT_VALIDITY_DAYS,
  JobsService,
} from "@services/jobs/jobs-service";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { Briefcase, Calendar, DollarSign, Users } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ErrorMessage } from "@/components/common/error-message";
import { MyItemsPageLayout } from "@/components/common/my-items-page-layout";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { isFeatureEnabled } from "@/settings/features";
import type { Job } from "@/types/jobs";
import { formatDate } from "@/utils/format-date";
import { isJobExpired } from "@/utils/job-expiry";
import { MyJobsPageSEO } from "../../components/seo/seo-wrapper";

const MyJobsPage: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser, isSessionReady } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { profile } = useUser();
  const { deleteJob } = useJobs();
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

  const extend = useMutation({
    mutationFn: JobsService.extendJob,
    onSuccess: () => {
      toast.success(t("jobs.my.extended"));
      queryClient.invalidateQueries({ queryKey: ["my-jobs"] });
    },
    onError: () => toast.error(t("common.error", "Something went wrong")),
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
        description={t(
          "jobs.my.description",
          "Manage your job offers and applications"
        )}
        emptyDescription={t(
          "jobs.my.empty",
          "You don't have any job offers yet."
        )}
        emptyIcon={Briefcase}
        emptyTitle={t("jobs.my.emptyTitle", "No job offers")}
        error={isError ? t("common.error", "Something went wrong") : null}
        heroAnimatedIcons={[
          {
            icon: Briefcase,
            position: "left-10 top-10",
            animation: "float-slow",
          },
          {
            icon: DollarSign,
            position: "right-20 top-20",
            animation: "float-delayed",
          },
          { icon: Users, position: "left-20 bottom-20", animation: "float" },
          {
            icon: Calendar,
            position: "right-10 bottom-10",
            animation: "float-slow",
          },
        ]}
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
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {jobs.map((job) => (
            <div
              className="rounded-lg border bg-card p-4 shadow-sm transition-shadow hover:shadow-md"
              key={job.id}
            >
              <div className="mb-1 font-medium text-lg">{job.title}</div>
              <div className="text-muted-foreground text-sm">
                {job.company} • {job.location}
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
              <div className="mt-3 flex flex-wrap items-center gap-3">
                {job.valid_until && (
                  <Button
                    disabled={extend.isPending}
                    onClick={() => extend.mutate(job.id)}
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    {t("jobs.my.extend", { days: DEFAULT_VALIDITY_DAYS })}
                  </Button>
                )}
                <Link
                  className="inline-flex items-center rounded-md bg-primary px-3 py-1.5 text-sm text-white hover:bg-primary-hover"
                  params={{ id: job.id }}
                  to="/me/jobs/$id"
                >
                  {t("common.edit", "Edit")}
                </Link>
                <Button
                  onClick={() => setJobToDelete(job)}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  {t("common.delete", "Delete")}
                </Button>
              </div>
            </div>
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
