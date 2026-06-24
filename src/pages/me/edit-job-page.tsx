import { useAuth } from "@contexts/auth/auth-context";
import { useJobs } from "@contexts/jobs/jobs-context";
import { useUser } from "@contexts/user/user-context";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams } from "@tanstack/react-router";
import { ArrowLeft, Users } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { PageLayout } from "@/components/common/page-layout";
import { JobForm, jobToFormData } from "@/components/forms/jobs/job-form";
import { ApplicationsList } from "@/components/jobs/applications-list";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { JobsService } from "@/services/jobs/jobs-service";
import type {
  ApplicationStatus,
  ApplicationWithDetails,
  CreateJobData,
  Job,
  UpdateJobData,
} from "@/types/jobs";
import { ErrorMessage } from "../../components/common/error-message";
import { CreateJobPageSEO } from "../../components/seo/seo-wrapper";

const EditJobPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { profile } = useUser();
  const { getJobById } = useJobs();
  const { updateJob, loading, error } = useJobs();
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
    queryFn: () => getJobById(jobId),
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
        const apps = await JobsService.getJobApplications(job.id, currentUser);
        setApplications(apps);
      } catch (err) {
        console.error("Failed to load applications:", err);
        setApplications([]);
      } finally {
        setApplicationsLoading(false);
      }
    }
    void loadApplications();
  }, [job, currentUser]);

  const handleUpdateApplicationStatus = async (
    applicationId: string,
    status: ApplicationStatus
  ): Promise<void> => {
    if (!currentUser) {
      return;
    }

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

    await updateJob(job.id, data as UpdateJobData, currentUser, profile);
    navigate({ to: "/me/jobs" });
  };

  const handleCancel = () => {
    navigate({ to: "/me/jobs" });
  };

  if (isLoading) {
    return (
      <CreateJobPageSEO>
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
      <CreateJobPageSEO>
        <PageLayout title={t("jobs.edit.title", "Edit Job Offer")}>
          <Card>
            <CardContent className="pt-6">
              <ErrorMessage
                message={queryError?.message || "Failed to load job."}
              />
            </CardContent>
          </Card>
        </PageLayout>
      </CreateJobPageSEO>
    );
  }

  if (!job) {
    return (
      <CreateJobPageSEO>
        <PageLayout title={t("jobs.edit.title", "Edit Job Offer")}>
          <Card>
            <CardContent className="pt-6">
              <ErrorMessage message="Job not found." />
            </CardContent>
          </Card>
        </PageLayout>
      </CreateJobPageSEO>
    );
  }

  if (!currentUser) {
    return (
      <CreateJobPageSEO>
        <PageLayout title={t("jobs.edit.title", "Edit Job Offer")}>
          <Card>
            <CardContent className="pt-6">
              <ErrorMessage message="You must be logged in to edit jobs." />
            </CardContent>
          </Card>
        </PageLayout>
      </CreateJobPageSEO>
    );
  }

  if (job.author_id !== currentUser.id) {
    return (
      <CreateJobPageSEO>
        <PageLayout title={t("jobs.edit.title", "Edit Job Offer")}>
          <Card>
            <CardContent className="pt-6">
              <ErrorMessage message="You can only edit your own job offers." />
            </CardContent>
          </Card>
        </PageLayout>
      </CreateJobPageSEO>
    );
  }

  return (
    <CreateJobPageSEO>
      <PageLayout maxWidth="lg" title={t("jobs.edit.title", "Edit Job Offer")}>
        {/* Back Button */}
        <Button
          className="mb-6 flex items-center gap-2"
          onClick={() => navigate({ to: "/me/jobs" })}
          variant="ghost"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("common.back", "Back")}
        </Button>

        {/* Form */}
        <JobForm
          cancelLabel={t("common.cancel", "Cancel")}
          error={error}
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
