import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import type {
  ApplicationStatus,
  ApplicationWithDetails,
} from "../../types/jobs";
import { Badge } from "../ui/badge";
import { Card } from "../ui/card";

const HTTP_URL = /^https?:\/\//i;

type ApplicationCardProps = {
  application: ApplicationWithDetails;
  showJob?: boolean;
  showApplicant?: boolean;
  showActions?: boolean;
  onUpdateStatus?: (applicationId: string, status: ApplicationStatus) => void;
  onWithdraw?: (applicationId: string) => void;
};

export function ApplicationCard({
  application,
  showJob = false,
  showApplicant = false,
  showActions = false,
  onUpdateStatus,
  onWithdraw,
}: ApplicationCardProps) {
  const { t, i18n } = useTranslation();
  const statusColors: Record<ApplicationStatus, string> = {
    PENDING: "bg-yellow-100 text-yellow-800",
    ACCEPTED: "bg-green-100 text-green-800",
    REJECTED: "bg-red-100 text-red-800",
    WITHDRAWN: "bg-gray-100 text-gray-800",
  };

  return (
    <Card className="p-4">
      {/* Header */}
      <div className="mb-3 flex items-start justify-between">
        <div>
          {showJob && application.job && (
            <div className="mb-2">
              <Link
                className="font-semibold text-lg hover:text-blue-600"
                params={{ jobId: application.job_id }}
                to="/marketplace/jobs/$jobId"
              >
                {application.job.title}
              </Link>
              <p className="text-gray-500 text-sm">
                {application.job.company} • {application.job.location}
              </p>
            </div>
          )}

          {showApplicant && application.applicant && (
            <Link
              className="flex items-center gap-2 hover:text-blue-600"
              params={{ uid: application.applicant_id }}
              to="/users/$uid"
            >
              {application.applicant.profile_picture ? (
                <img
                  alt={application.applicant.name}
                  className="h-10 w-10 rounded-full object-cover"
                  height={40}
                  loading="lazy"
                  src={application.applicant.profile_picture}
                  width={40}
                />
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-300">
                  👤
                </div>
              )}
              <div>
                <p className="font-medium">{application.applicant.name}</p>
                {application.applicant.email && (
                  <p className="text-gray-500 text-xs">
                    {application.applicant.email}
                  </p>
                )}
              </div>
            </Link>
          )}
        </div>

        <Badge
          className={statusColors[application.status as ApplicationStatus]}
        >
          {t(
            `listings.offers.status.${application.status?.toLowerCase() || "pending"}`,
            application.status || "PENDING"
          )}
        </Badge>
      </div>

      {/* Cover Letter */}
      {application.cover_letter && (
        <div className="mb-3">
          <p className="mb-1 font-medium text-gray-700 text-sm">
            {t("jobs.apply.coverLetter", "Cover Letter")}
          </p>
          <p className="line-clamp-3 text-gray-600 text-sm">
            {application.cover_letter}
          </p>
        </div>
      )}

      {/* Resume Link */}
      {application.resume_url && HTTP_URL.test(application.resume_url) && (
        <div className="mb-3">
          <a
            className="text-blue-600 text-sm hover:underline"
            href={application.resume_url}
            rel="noopener noreferrer"
            target="_blank"
          >
            📄 {t("jobs.application.viewResume", "View résumé")}
          </a>
        </div>
      )}

      {/* Applied Date */}
      {application.created_at && (
        <p className="mb-3 text-gray-500 text-xs">
          {t("jobs.application.appliedOn", {
            defaultValue: "Applied on {{date}}",
            date: new Date(application.created_at).toLocaleDateString(
              i18n.resolvedLanguage
            ),
            interpolation: { escapeValue: false },
          })}
        </p>
      )}

      {/* Actions */}
      {showActions && (
        <div className="flex gap-2 border-t pt-3">
          {application.status === "PENDING" && onUpdateStatus && (
            <>
              <button
                className="flex-1 rounded bg-green-600 px-3 py-2 text-sm text-white hover:bg-green-700"
                onClick={() => onUpdateStatus(application.id, "ACCEPTED")}
                type="button"
              >
                {t("jobs.application.accept", "Accept")}
              </button>
              <button
                className="flex-1 rounded bg-red-600 px-3 py-2 text-sm text-white hover:bg-red-700"
                onClick={() => onUpdateStatus(application.id, "REJECTED")}
                type="button"
              >
                {t("listings.offers.reject", "Reject")}
              </button>
            </>
          )}

          {application.status === "PENDING" && onWithdraw && (
            <button
              className="flex-1 rounded bg-gray-600 px-3 py-2 text-sm text-white hover:bg-gray-700"
              onClick={() => onWithdraw(application.id)}
              type="button"
            >
              {t("jobs.application.withdraw", "Withdraw application")}
            </button>
          )}
        </div>
      )}
    </Card>
  );
}
