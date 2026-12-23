import { useTranslation } from "react-i18next";
import type { TravelLog } from "../../types/travel-logs";
import { ListContainer } from "../common/list-container";
import { ListItemSkeleton } from "../common/list-skeletons";
import { TravelLogCard } from "./travel-log-card";

type TravelLogsListProps = {
  logs: TravelLog[];
  loading?: boolean;
  emptyMessage?: string;
  showActions?: boolean;
  onEdit?: (log: TravelLog) => void;
  onDelete?: (log: TravelLog) => void;
};

export function TravelLogsList({
  logs,
  loading = false,
  emptyMessage,
  showActions = false,
  onEdit,
  onDelete,
}: TravelLogsListProps) {
  const { t } = useTranslation();

  return (
    <ListContainer
      emptyMessage={
        emptyMessage ?? t("travelLogs.noLogs", "No travel logs found")
      }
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
      renderSkeleton={() => <ListItemSkeleton height="h-64" />}
      skeletonCount={3}
    />
  );
}
