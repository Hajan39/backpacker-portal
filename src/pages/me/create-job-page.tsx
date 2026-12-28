import { useAuth } from "@contexts/auth/auth-context";
import { useUser } from "@contexts/user/user-context";
import { useNavigate } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { PageLayout } from "@/components/common/page-layout";
import { JobForm } from "@/components/forms/jobs/job-form";
import { CreateJobPageSEO } from "@/components/seo/seo-wrapper";
import { Button } from "@/components/ui/button";
import { clearDraft } from "@/hooks/use-draft";
import { useJobChanges } from "@/hooks/use-job-changes";
import type { CreateJobData, UpdateJobData } from "@/types/jobs";

const DRAFT = "job";

const CreateJobPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser, isSessionReady } = useAuth();
  const { profile } = useUser();
  const { createJob, loading } = useJobChanges();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [cause, setCause] = useState<unknown>(null);

  const handleSubmit = useCallback(
    async (
      data:
        | Omit<CreateJobData, "author_id" | "created_at" | "updated_at" | "id">
        | UpdateJobData
    ) => {
      if (!currentUser) {
        return;
      }

      // Ensure author_id is set for CreateJobData
      const jobData: CreateJobData = {
        title: data.title!,
        company: data.company!,
        location: data.location!,
        salary: data.salary!,
        salary_amount: data.salary_amount,
        salary_currency: data.salary_currency,
        salary_frequency: data.salary_frequency,
        employment_type: data.employment_type,
        description: data.description!,
        category: data.category!,
        duration: data.duration!,
        accommodation: data.accommodation ?? false,
        tags: data.tags ?? [],
        author_id: currentUser.id,
      };

      setSubmitError(null);
      try {
        await createJob(jobData, currentUser, profile);
      } catch (err) {
        console.error("Failed to create job:", err);
        setCause(err);
        setSubmitError(
          t(
            "jobs.errors.createFailed",
            "Could not create the job posting. Please try again."
          )
        );
        return;
      }
      clearDraft(DRAFT, currentUser.id);
      navigate({ to: "/me/jobs" });
    },
    [currentUser, profile, createJob, navigate, t]
  );

  const handleCancel = useCallback(() => {
    if (currentUser) {
      clearDraft(DRAFT, currentUser.id);
    }
    navigate({ to: "/me/jobs" });
  }, [currentUser, navigate]);

  useEffect(() => {
    // Redirect if user is not authenticated
    if (isSessionReady && !currentUser) {
      navigate({ to: "/" });
      return;
    }
  }, [currentUser, navigate, isSessionReady]);

  if (!currentUser) {
    return null;
  }

  return (
    <CreateJobPageSEO>
      <PageLayout
        maxWidth="lg"
        title={t("jobs.create.title", "Create Job Offer")}
      >
        {/* Back Button */}
        <Button
          className="-mt-3 -ml-4 mb-2 flex items-center gap-2"
          onClick={() => navigate({ to: "/me/jobs" })}
          variant="ghost"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("commandPalette.myJobs", "My jobs")}
        </Button>

        {/* Form */}
        <JobForm
          cancelLabel={t("common.cancel", "Cancel")}
          cause={cause}
          draftName={DRAFT}
          error={submitError}
          loading={loading}
          onCancel={handleCancel}
          onSubmit={handleSubmit}
          submitLabel={t("jobs.create.submit", "Create Job Posting")}
        />
      </PageLayout>
    </CreateJobPageSEO>
  );
};

export default CreateJobPage;
