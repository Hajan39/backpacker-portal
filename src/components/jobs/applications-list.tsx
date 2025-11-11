import type { ApplicationWithDetails } from "../../types/jobs";
import { ApplicationStatus } from "../../types/jobs";
import { ApplicationCard } from "./application-card";
import { ListContainer } from "../common/list-container";
import { ListItemSkeleton } from "../common/list-skeletons";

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
    return (
        <ListContainer
            items={applications}
            loading={loading}
            emptyMessage={emptyMessage}
            layout="list"
            skeletonCount={3}
            renderSkeleton={() => <ListItemSkeleton height="h-40" />}
            renderItem={(application) => (
                <ApplicationCard
                    key={application.id}
                    application={application}
                    showJob={showJob}
                    showApplicant={showApplicant}
                    showActions={showActions}
                    onUpdateStatus={onUpdateStatus}
                    onWithdraw={onWithdraw}
                />
            )}
        />
    );
}

