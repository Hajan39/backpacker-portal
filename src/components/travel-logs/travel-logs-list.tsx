import type { TravelLog } from "../../types/travel-logs";
import { ListContainer } from "../common/list-container";
import { ListItemSkeleton } from "../common/list-skeletons";
import { TravelLogCard } from "./travel-log-card";

interface TravelLogsListProps {
  logs: TravelLog[];
  loading?: boolean;
  emptyMessage?: string;
  showActions?: boolean;
  onEdit?: (log: TravelLog) => void;
  onDelete?: (log: TravelLog) => void;
}

export function TravelLogsList({
  logs,
  loading = false,
  emptyMessage = "No travel logs found",
  showActions = false,
  onEdit,
  onDelete,
}: TravelLogsListProps) {
  return (
    <ListContainer
      emptyMessage={emptyMessage}
      items={logs}
      layout="grid"
      loading={loading}
      renderItem={(log) => (
        <TravelLogCard
          key={log.id}
          log={log}
          onDelete={onDelete}
          onEdit={onEdit}
          showActions={showActions}
        />
      )}
      renderSkeleton={() => <ListItemSkeleton height="h-80" />}
      skeletonCount={6}
    />
  );
}
