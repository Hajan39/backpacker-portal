import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import type { CreateApplicationData } from "../../../types/jobs";
import { ApplicationStatus } from "../../../types/jobs";
import { useAuth } from "@contexts/auth/auth-context";
import { Textarea } from "../../ui/textarea";
import { Input } from "../../ui/input";
import { ErrorMessage } from "../../common/error-message";
import { JobsService } from "@services/jobs/jobs-service";

interface ApplyJobFormProps {
    jobId: string;
    onSuccess?: () => void;
    onCancel?: () => void;
}

export function ApplyJobForm({
    jobId,
    onSuccess,
    onCancel,
}: ApplyJobFormProps) {
    const navigate = useNavigate();
    const { currentUser } = useAuth();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [formData, setFormData] = useState<CreateApplicationData>({
        job_id: jobId,
        applicant_id: currentUser?.id || "",
        status: ApplicationStatus.PENDING,
        cover_letter: "",
        resume_url: "",
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!currentUser) {
            setError("You must be logged in to apply for a job");
            return;
        }

        if (!formData.cover_letter?.trim()) {
            setError("Cover letter is required");
            return;
        }

        setLoading(true);
        setError(null);

        try {
            await JobsService.applyForJob(jobId, {
                cover_letter: formData.cover_letter || "",
                resume_url: formData.resume_url || "",
                job_id: jobId,
                applicant_id: currentUser.id,
                status: ApplicationStatus.PENDING,
            }, currentUser);

            onSuccess?.();
            navigate({ to: "/marketplace/jobs/$jobId", params: { jobId } });
        } catch (err) {
            console.error("Error applying for job:", err);
            setError(
                err instanceof Error ? err.message : "Failed to apply for job"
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
        <form onSubmit={handleSubmit} className="space-y-6">
            {/* Cover Letter */}
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                    Cover Letter *
                </label>
                <Textarea
                    value={formData.cover_letter || ""}
                    onChange={(e) =>
                        setFormData({ ...formData, cover_letter: e.target.value })
                    }
                    placeholder="Tell us why you're interested in this position..."
                    rows={8}
                    required
                />
                <p className="text-xs text-gray-500 mt-1">
                    Explain your experience, skills, and why you'd be a great fit.
                </p>
            </div>

            {/* Resume URL */}
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                    Resume URL (optional)
                </label>
                <Input
                    type="url"
                    value={formData.resume_url || ""}
                    onChange={(e) =>
                        setFormData({ ...formData, resume_url: e.target.value })
                    }
                    placeholder="https://example.com/my-resume.pdf"
                />
                <p className="text-xs text-gray-500 mt-1">
                    Provide a link to your online resume or portfolio (Google Drive,
                    Dropbox, personal website, etc.)
                </p>
            </div>

            {error && <ErrorMessage message={error} />}

            <div className="flex gap-3">
                <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {loading ? "Submitting..." : "Submit Application"}
                </button>
                <button
                    type="button"
                    onClick={handleCancel}
                    className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50"
                >
                    Cancel
                </button>
            </div>
        </form>
    );
}

