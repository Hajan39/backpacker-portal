import { Link } from "@tanstack/react-router";
import type { ApplicationWithDetails } from "../../types/jobs";
import { ApplicationStatus } from "../../types/jobs";
import { Badge } from "../ui/badge";
import { Card } from "../ui/card";
import dayjs from "dayjs";

interface ApplicationCardProps {
    application: ApplicationWithDetails;
    showJob?: boolean;
    showApplicant?: boolean;
    showActions?: boolean;
    onUpdateStatus?: (
        applicationId: string,
        status: ApplicationStatus
    ) => void;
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
            <div className="flex items-start justify-between mb-3">
                <div>
                    {showJob && application.job && (
                        <div className="mb-2">
                            <Link
                                to="/marketplace/jobs/$jobId"
                                params={{ jobId: application.job_id }}
                                className="font-semibold text-lg hover:text-blue-600"
                            >
                                {application.job.title}
                            </Link>
                            <p className="text-sm text-gray-500">
                                {application.job.company} • {application.job.location}
                            </p>
                        </div>
                    )}

                    {showApplicant && application.applicant && (
                        <Link
                            to="/users/$uid"
                            params={{ uid: application.applicant_id }}
                            className="flex items-center gap-2 hover:text-blue-600"
                        >
                            {application.applicant.profile_picture ? (
                                <img
                                    src={application.applicant.profile_picture}
                                    alt={application.applicant.name}
                                    className="w-10 h-10 rounded-full object-cover"
                                />
                            ) : (
                                <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center">
                                    👤
                                </div>
                            )}
                            <div>
                                <p className="font-medium">{application.applicant.name}</p>
                                {application.applicant.email && (
                                    <p className="text-xs text-gray-500">
                                        {application.applicant.email}
                                    </p>
                                )}
                            </div>
                        </Link>
                    )}
                </div>

                <Badge className={statusColors[application.status as ApplicationStatus]}>
                    {application.status}
                </Badge>
            </div>

            {/* Cover Letter */}
            {application.cover_letter && (
                <div className="mb-3">
                    <p className="text-sm font-medium text-gray-700 mb-1">
                        Cover Letter:
                    </p>
                    <p className="text-sm text-gray-600 line-clamp-3">
                        {application.cover_letter}
                    </p>
                </div>
            )}

            {/* Resume Link */}
            {application.resume_url && (
                <div className="mb-3">
                    <a
                        href={application.resume_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-blue-600 hover:underline"
                    >
                        📄 View Resume
                    </a>
                </div>
            )}

            {/* Applied Date */}
            <p className="text-xs text-gray-500 mb-3">
                Applied on {application.created_at ? dayjs(application.created_at).format('DD.MM.YYYY') : ''}
            </p>

            {/* Actions */}
            {showActions && (
                <div className="flex gap-2 pt-3 border-t">
                    {application.status === ApplicationStatus.PENDING &&
                        onUpdateStatus && (
                            <>
                                <button
                                    type="button"
                                    onClick={() =>
                                        onUpdateStatus(application.id, ApplicationStatus.ACCEPTED)
                                    }
                                    className="flex-1 px-3 py-2 text-sm bg-green-600 text-white rounded hover:bg-green-700"
                                >
                                    Accept
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        onUpdateStatus(application.id, ApplicationStatus.REJECTED)
                                    }
                                    className="flex-1 px-3 py-2 text-sm bg-red-600 text-white rounded hover:bg-red-700"
                                >
                                    Reject
                                </button>
                            </>
                        )}

                    {application.status === ApplicationStatus.PENDING &&
                        onWithdraw && (
                            <button
                                type="button"
                                onClick={() => onWithdraw(application.id)}
                                className="flex-1 px-3 py-2 text-sm bg-gray-600 text-white rounded hover:bg-gray-700"
                            >
                                Withdraw
                            </button>
                        )}
                </div>
            )}
        </Card>
    );
}

