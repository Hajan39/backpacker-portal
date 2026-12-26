import { ListContainer } from "@/components/common/list-container";
import { ListItemSkeleton } from "@/components/common/list-skeletons";
import type { ApplicationStatus, ApplicationWithDetails } from "@/types/jobs";
import { ApplicationCard } from "./application-card";

type ApplicationsListProps = {
  applications: ApplicationWithDetails[];
  loading?: boolean;
  emptyMessage?: string;
  showJob?: boolean;
  showApplicant?: boolean;
  showActions?: boolean;
  onUpdateStatus?: (
    applicationId: string,
    status: ApplicationStatus
  ) => Promise<void>;
  onWithdraw?: (applicationId: string) => Promise<void>;
};

export function ApplicationsList({
  applications,
  loading = false,
  emptyMessage,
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
      renderSkeleton={() => <ListItemSkeleton height="h-28" />}
      skeletonCount={2}
    />
  );
}
