import { useAuth } from "@contexts/auth/auth-context";
import { useUser } from "@contexts/user/user-context";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams } from "@tanstack/react-router";
import { ArrowLeft, Users } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ErrorMessage } from "@/components/common/error-message";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { ViewAsOthers } from "@/components/common/owner-bar";
import { PageLayout } from "@/components/common/page-layout";
import { JobForm, jobToFormData } from "@/components/forms/jobs/job-form";
import { ApplicationsList } from "@/components/jobs/applications-list";
import { CreateJobPageSEO } from "@/components/seo/seo-wrapper";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useJobChanges } from "@/hooks/use-job-changes";
import { JobsService } from "@/services/jobs/jobs-service";
import type {
  ApplicationStatus,
  ApplicationWithDetails,
  CreateJobData,
  Job,
  UpdateJobData,
} from "@/types/jobs";

const EditJobPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { profile } = useUser();
  const { updateJob, loading } = useJobChanges();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [cause, setCause] = useState<unknown>(null);
  const [applicationsError, setApplicationsError] = useState<string | null>(
    null
  );
  const { id: jobId } = useParams({ from: "/me/jobs/$id" });

  const [applications, setApplications] = useState<ApplicationWithDetails[]>(
    []
  );
  const [applicationsLoading, setApplicationsLoading] = useState(false);

  const [job, setJob] = useState<Job | null>(null);
  const {
    data,
    isLoading: jobLoading,
    isError,
    error: queryError,
  } = useQuery<Job | null, Error>({
    queryKey: ["job", jobId],
    queryFn: () => JobsService.getJobById(jobId),
  });

  const isLoading = jobLoading;

  useEffect(() => {
    setJob(data ?? null);
  }, [data]);

  // Load applications for this job
  useEffect(() => {
    async function loadApplications(): Promise<void> {
      if (!job) {
        return;
      }

      if (!currentUser) {
        return;
      }

      try {
        setApplicationsLoading(true);
        setApplicationsError(null);
        const apps = await JobsService.getJobApplications(job.id, currentUser);
        setApplications(apps);
      } catch (err) {
        console.error("Failed to load applications:", err);
        setApplications([]);
        setApplicationsError(
          t("jobs.applications.loadError", "Could not load applications.")
        );
      } finally {
        setApplicationsLoading(false);
      }
    }
    void loadApplications();
  }, [job, currentUser, t]);

  const handleUpdateApplicationStatus = async (
    applicationId: string,
    status: ApplicationStatus
  ): Promise<void> => {
    if (!currentUser) {
      return;
    }

    setApplicationsError(null);
    try {
      await JobsService.updateApplicationStatus(
        applicationId,
        status,
        currentUser
      );
      // Reload applications
      if (job) {
        const apps = await JobsService.getJobApplications(job.id, currentUser);
        setApplications(apps);
      }
    } catch (err) {
      console.error("Failed to update application status:", err);
      setApplicationsError(
        t(
          "jobs.applications.updateError",
          "Could not update the application. Please try again."
        )
      );
    }
  };

  const handleSubmit = async (
    data:
      | Omit<CreateJobData, "author_id" | "created_at" | "updated_at" | "id">
      | UpdateJobData
  ) => {
    if (!(job && currentUser)) {
      return;
    }

    setSubmitError(null);
    try {
      await updateJob(job.id, data as UpdateJobData, currentUser, profile);
    } catch (err) {
      console.error("Failed to update job:", err);
      setCause(err);
      setSubmitError(
        t(
          "jobs.errors.updateFailed",
          "Could not save the job posting. Please try again."
        )
      );
      return;
    }
    navigate({ to: "/me/jobs" });
  };

  const handleCancel = () => {
    navigate({ to: "/me/jobs" });
  };

  if (isLoading) {
    return (
      <CreateJobPageSEO title="Edit Job Offer">
        <PageLayout title={t("jobs.edit.title", "Edit Job Offer")}>
          <div className="flex items-center justify-center py-12">
            <LoadingSpinner />
            <span className="ml-3 text-muted-foreground">
              {t("common.loading", "Loading...")}
            </span>
          </div>
        </PageLayout>
      </CreateJobPageSEO>
    );
  }

  if (isError) {
    return (
      <CreateJobPageSEO title="Edit Job Offer">
        <PageLayout title={t("jobs.edit.title", "Edit Job Offer")}>
          <Card>
            <CardContent>
              <ErrorMessage
                message={
                  queryError?.message ||
                  t("jobs.edit.loadError", "Failed to load job.")
                }
              />
            </CardContent>
          </Card>
        </PageLayout>
      </CreateJobPageSEO>
    );
  }

  if (!job) {
    return (
      <CreateJobPageSEO title="Edit Job Offer">
        <PageLayout title={t("jobs.edit.title", "Edit Job Offer")}>
          <Card>
            <CardContent>
              <ErrorMessage
                message={t("jobs.errors.jobNotFound", "Job posting not found")}
              />
            </CardContent>
          </Card>
        </PageLayout>
      </CreateJobPageSEO>
    );
  }

  if (!currentUser) {
    return (
      <CreateJobPageSEO title="Edit Job Offer">
        <PageLayout title={t("jobs.edit.title", "Edit Job Offer")}>
          <Card>
            <CardContent>
              <ErrorMessage
                message={t(
                  "jobs.edit.loginRequired",
                  "You must be logged in to edit jobs."
                )}
              />
            </CardContent>
          </Card>
        </PageLayout>
      </CreateJobPageSEO>
    );
  }

  if (job.author_id !== currentUser.id) {
    return (
      <CreateJobPageSEO title="Edit Job Offer">
        <PageLayout title={t("jobs.edit.title", "Edit Job Offer")}>
          <Card>
            <CardContent>
              <ErrorMessage
                message={t(
                  "jobs.edit.notOwner",
                  "You can only edit your own job offers."
                )}
              />
            </CardContent>
          </Card>
        </PageLayout>
      </CreateJobPageSEO>
    );
  }

  return (
    <CreateJobPageSEO title="Edit Job Offer">
      <PageLayout maxWidth="lg" title={t("jobs.edit.title", "Edit Job Offer")}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <Button
            className="-ml-4 flex items-center gap-2"
            onClick={() => navigate({ to: "/me/jobs" })}
            variant="ghost"
          >
            <ArrowLeft className="h-4 w-4" />
            {t("commandPalette.myJobs", "My jobs")}
          </Button>
          <ViewAsOthers
            params={{ jobId: job.id }}
            to="/marketplace/jobs/$jobId"
          />
        </div>

        {/* Form */}
        <JobForm
          cancelLabel={t("common.cancel", "Cancel")}
          cause={cause}
          editing
          error={submitError}
          initialValues={jobToFormData(job)}
          loading={loading}
          onCancel={handleCancel}
          onSubmit={handleSubmit}
          submitLabel={t("common.save", "Save Changes")}
        />

        {/* Applications Section */}
        <Card className="mt-8">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              <CardTitle>
                {t("jobs.applications.title", "Applications")} (
                {applications.length})
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            {applicationsError && (
              <ErrorMessage className="mb-4" message={applicationsError} />
            )}
            <ApplicationsList
              applications={applications}
              emptyMessage={t("jobs.applications.empty", "No applications yet")}
              loading={applicationsLoading}
              onUpdateStatus={handleUpdateApplicationStatus}
              showActions={true}
              showApplicant={true}
              showJob={false}
            />
          </CardContent>
        </Card>
      </PageLayout>
    </CreateJobPageSEO>
  );
};

export default EditJobPage;
