import { Link } from "@tanstack/react-router";
import dayjs from "dayjs";
import type { ApplicationWithDetails } from "../../types/jobs";
import { ApplicationStatus } from "../../types/jobs";
import { Badge } from "../ui/badge";
import { Card } from "../ui/card";

interface ApplicationCardProps {
  application: ApplicationWithDetails;
  showJob?: boolean;
  showApplicant?: boolean;
  showActions?: boolean;
  onUpdateStatus?: (applicationId: string, status: ApplicationStatus) => void;
  onWithdraw?: (applicationId: string) => void;
}

export function ApplicationCard({
  application,
  showJob = false,
  showApplicant = false,
  showActions = false,
  onUpdateStatus,
  onWithdraw,
}: ApplicationCardProps) {
  const statusColors = {
    [ApplicationStatus.PENDING]: "bg-yellow-100 text-yellow-800",
    [ApplicationStatus.ACCEPTED]: "bg-green-100 text-green-800",
    [ApplicationStatus.REJECTED]: "bg-red-100 text-red-800",
    [ApplicationStatus.WITHDRAWN]: "bg-gray-100 text-gray-800",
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
                  src={application.applicant.profile_picture}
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
          {application.status}
        </Badge>
      </div>

      {/* Cover Letter */}
      {application.cover_letter && (
        <div className="mb-3">
          <p className="mb-1 font-medium text-gray-700 text-sm">
            Cover Letter:
          </p>
          <p className="line-clamp-3 text-gray-600 text-sm">
            {application.cover_letter}
          </p>
        </div>
      )}

      {/* Resume Link */}
      {application.resume_url && (
        <div className="mb-3">
          <a
            className="text-blue-600 text-sm hover:underline"
            href={application.resume_url}
            rel="noopener noreferrer"
            target="_blank"
          >
            📄 View Resume
          </a>
        </div>
      )}

      {/* Applied Date */}
      <p className="mb-3 text-gray-500 text-xs">
        Applied on{" "}
        {application.created_at
          ? dayjs(application.created_at).format("DD.MM.YYYY")
          : ""}
      </p>

      {/* Actions */}
      {showActions && (
        <div className="flex gap-2 border-t pt-3">
          {application.status === ApplicationStatus.PENDING &&
            onUpdateStatus && (
              <>
                <button
                  className="flex-1 rounded bg-green-600 px-3 py-2 text-sm text-white hover:bg-green-700"
                  onClick={() =>
                    onUpdateStatus(application.id, ApplicationStatus.ACCEPTED)
                  }
                  type="button"
                >
                  Accept
                </button>
                <button
                  className="flex-1 rounded bg-red-600 px-3 py-2 text-sm text-white hover:bg-red-700"
                  onClick={() =>
                    onUpdateStatus(application.id, ApplicationStatus.REJECTED)
                  }
                  type="button"
                >
                  Reject
                </button>
              </>
            )}

          {application.status === ApplicationStatus.PENDING && onWithdraw && (
            <button
              className="flex-1 rounded bg-gray-600 px-3 py-2 text-sm text-white hover:bg-gray-700"
              onClick={() => onWithdraw(application.id)}
              type="button"
            >
              Withdraw
            </button>
          )}
        </div>
      )}
    </Card>
  );
}
