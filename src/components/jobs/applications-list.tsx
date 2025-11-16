import type {
  ApplicationStatus,
  ApplicationWithDetails,
} from "../../types/jobs";
import { ListContainer } from "../common/list-container";
import { ListItemSkeleton } from "../common/list-skeletons";
import { ApplicationCard } from "./application-card";

interface ApplicationsListProps {
  applications: ApplicationWithDetails[];
  loading?: boolean;
  emptyMessage?: string;
  showJob?: boolean;
  showApplicant?: boolean;
  showActions?: boolean;
  onUpdateStatus?: (applicationId: string, status: ApplicationStatus) => void;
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
      emptyMessage={emptyMessage}
      items={applications}
      layout="list"
      loading={loading}
      renderItem={(application) => (
        <ApplicationCard
          application={application}
          key={application.id}
          onUpdateStatus={onUpdateStatus}
          onWithdraw={onWithdraw}
          showActions={showActions}
          showApplicant={showApplicant}
          showJob={showJob}
        />
      )}
      renderSkeleton={() => <ListItemSkeleton height="h-40" />}
      skeletonCount={3}
    />
  );
}
