import { useAuth } from "@contexts/auth/auth-context";
import { useJobs } from "@contexts/jobs/jobs-context";
import { useUser } from "@contexts/user/user-context";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { PageLayout } from "@/components/common/page-layout";
import { JobForm, jobToFormData } from "@/components/forms/jobs/job-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { CreateJobData, Job, UpdateJobData } from "@/types/jobs";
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
            <div className="h-8 w-8 animate-spin rounded-full border-primary-600 border-b-2" />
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
      </PageLayout>
    </CreateJobPageSEO>
  );
};

export default EditJobPage;
