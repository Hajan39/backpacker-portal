import type { ApplicationWithDetails } from "../../types/jobs";
import { ApplicationStatus } from "../../types/jobs";
import { ApplicationCard } from "./application-card";

interface ApplicationsListProps {
    applications: ApplicationWithDetails[];
    loading?: boolean;
    emptyMessage?: string;
    showJob?: boolean;
    showApplicant?: boolean;
    showActions?: boolean;
    onUpdateStatus?: (
        applicationId: string,
        status: ApplicationStatus
    ) => void;
    onWithdraw?: (applicationId: string) => void;
}

export function ApplicationsList({
    applications,
    loading = false,
    emptyMessage = "No applications found",
    showJob = false,
    showApplicant = false,
    showActions = false,
    onUpdateStatus,
    onWithdraw,
}: ApplicationsListProps) {
    if (loading) {
        return (
            <div className="space-y-4">
                {Array.from({ length: 3 }).map((_, i) => (
                    <div
                        key={i}
                        className="bg-gray-200 animate-pulse rounded-lg h-40"
                    />
                ))}
            </div>
        );
    }

    if (applications.length === 0) {
        return (
            <div className="text-center py-12">
                <p className="text-gray-500 text-lg">{emptyMessage}</p>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {applications.map((application) => (
                <ApplicationCard
                    key={application.id}
                    application={application}
                    showJob={showJob}
                    showApplicant={showApplicant}
                    showActions={showActions}
                    onUpdateStatus={onUpdateStatus}
                    onWithdraw={onWithdraw}
                />
            ))}
        </div>
    );
}

