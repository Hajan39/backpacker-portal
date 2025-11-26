import { useAuth } from "@contexts/auth/auth-context";
import { JobsService } from "@services/jobs/jobs-service";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { TablesInsert } from "@/types/database.types";
import { ErrorMessage } from "../../common/error-message";
import { Input } from "../../ui/input";
import { Textarea } from "../../ui/textarea";

type ApplyJobFormProps = {
  jobId: string;
  onSuccess?: () => void;
  onCancel?: () => void;
};

export function ApplyJobForm({
  jobId,
  onSuccess,
  onCancel,
}: ApplyJobFormProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState<TablesInsert<"applications">>({
    job_id: jobId,
    applicant_id: currentUser?.id || "",
    status: "PENDING",
    cover_letter: "",
    resume_url: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentUser) {
      setError(t("jobs.apply.errors.loginRequired"));
      return;
    }

    if (!formData.cover_letter?.trim()) {
      setError(t("jobs.apply.errors.coverLetterRequired"));
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await JobsService.applyForJob(
        jobId,
        {
          cover_letter: formData.cover_letter || "",
          resume_url: formData.resume_url || "",
          job_id: jobId,
          applicant_id: currentUser.id,
          status: "PENDING",
        },
        currentUser
      );

      onSuccess?.();
      navigate({ to: "/marketplace/jobs/$jobId", params: { jobId } });
    } catch (err) {
      console.error("Error applying for job:", err);
      setError(
        err instanceof Error ? err.message : t("jobs.apply.errors.failed")
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    if (onCancel) {
      onCancel();
    } else {
      navigate({ to: "/marketplace/jobs/$jobId", params: { jobId } });
    }
  };

  return (
    <form className="space-y-6" onSubmit={handleSubmit}>
      {/* Cover Letter */}
      <div>
        <label
          className="mb-1 block font-medium text-gray-700 text-sm"
          htmlFor="cover-letter"
        >
          {t("jobs.apply.coverLetter")} *
        </label>
        <Textarea
          id="cover-letter"
          onChange={(e) =>
            setFormData({ ...formData, cover_letter: e.target.value })
          }
          placeholder={t("jobs.apply.coverLetterPlaceholder")}
          required
          rows={8}
          value={formData.cover_letter || ""}
        />
        <p className="mt-1 text-gray-500 text-xs">
          {t("jobs.apply.coverLetterHint")}
        </p>
      </div>

      {/* Resume URL */}
      <div>
        <label
          className="mb-1 block font-medium text-gray-700 text-sm"
          htmlFor="resume-url"
        >
          {t("jobs.apply.resumeUrl")}
        </label>
        <Input
          id="resume-url"
          onChange={(e) =>
            setFormData({ ...formData, resume_url: e.target.value })
          }
          placeholder="https://example.com/my-resume.pdf"
          type="url"
          value={formData.resume_url || ""}
        />
        <p className="mt-1 text-gray-500 text-xs">
          {t("jobs.apply.resumeUrlHint")}
        </p>
      </div>

      {error && <ErrorMessage message={error} />}

      <div className="flex gap-3">
        <button
          className="flex-1 rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={loading}
          type="submit"
        >
          {loading ? t("jobs.apply.submitting") : t("jobs.apply.submit")}
        </button>
        <button
          className="rounded border border-gray-300 px-4 py-2 hover:bg-gray-50"
          onClick={handleCancel}
          type="button"
        >
          {t("common.cancel")}
        </button>
      </div>
    </form>
  );
}
