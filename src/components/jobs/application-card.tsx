import { Link } from "@tanstack/react-router";
import { FileText, User } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { ApplicationStatus, ApplicationWithDetails } from "@/types/jobs";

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
    PENDING: "bg-warning-soft text-warning",
    ACCEPTED: "bg-success-soft text-success",
    REJECTED: "bg-danger-soft text-danger",
    WITHDRAWN: "bg-muted text-foreground",
  };

  const canAct =
    showActions &&
    application.status === "PENDING" &&
    Boolean(onUpdateStatus || onWithdraw);

  return (
    <Card className="gap-0 p-4">
      {/* Header */}
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          {showJob && application.job && (
            <div className="mb-2">
              <Link
                className="font-semibold text-lg hover:text-primary"
                params={{ jobId: application.job_id }}
                to="/marketplace/jobs/$jobId"
              >
                {application.job.title}
              </Link>
              <p className="text-muted-foreground text-sm">
                {application.job.company} • {application.job.location}
              </p>
            </div>
          )}

          {showApplicant && application.applicant && (
            <Link
              className="flex items-center gap-2 hover:text-primary"
              params={{ uid: application.applicant_id }}
              to="/users/$uid"
            >
              {application.applicant.profile_picture ? (
                <img
                  alt={application.applicant.name}
                  className="h-10 w-10 shrink-0 rounded-full object-cover"
                  height={40}
                  loading="lazy"
                  src={application.applicant.profile_picture}
                  width={40}
                />
              ) : (
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted-strong">
                  <User aria-hidden="true" className="size-5" />
                </div>
              )}
              <div className="min-w-0">
                <p className="wrap-anywhere font-medium">
                  {application.applicant.name}
                </p>
                {application.applicant.email && (
                  <p className="wrap-anywhere text-muted-foreground text-xs">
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
          <p className="mb-1 font-medium text-foreground text-sm">
            {t("jobs.apply.coverLetter", "Cover Letter")}
          </p>
          <p className="line-clamp-3 text-muted-foreground text-sm">
            {application.cover_letter}
          </p>
        </div>
      )}

      {/* Resume Link */}
      {application.resume_url && HTTP_URL.test(application.resume_url) && (
        <div className="mb-3">
          <a
            className="inline-flex min-h-11 items-center gap-1.5 text-primary text-sm hover:underline"
            href={application.resume_url}
            rel="noopener noreferrer"
            target="_blank"
          >
            <FileText aria-hidden="true" className="size-4 shrink-0" />
            {t("jobs.application.viewResume", "View résumé")}
          </a>
        </div>
      )}

      {/* Applied Date */}
      {application.created_at && (
        <p className="text-muted-foreground text-xs">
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
      {canAct && (
        <div className="mt-3 flex gap-2 border-t pt-3">
          {application.status === "PENDING" && onUpdateStatus && (
            <>
              <button
                className="min-h-11 flex-1 rounded bg-success px-3 py-2 text-sm text-white hover:bg-success-hover"
                onClick={() => onUpdateStatus(application.id, "ACCEPTED")}
                type="button"
              >
                {t("jobs.application.accept", "Accept")}
              </button>
              <button
                className="min-h-11 flex-1 rounded bg-danger px-3 py-2 text-sm text-white hover:bg-danger-hover"
                onClick={() => onUpdateStatus(application.id, "REJECTED")}
                type="button"
              >
                {t("listings.offers.reject", "Reject")}
              </button>
            </>
          )}

          {application.status === "PENDING" && onWithdraw && (
            <button
              className="min-h-11 flex-1 rounded bg-night px-3 py-2 text-sm text-white hover:bg-night-soft"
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
