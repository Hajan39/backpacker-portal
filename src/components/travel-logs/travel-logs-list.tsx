import type { TravelLog } from "../../types/travel-logs";
import { TravelLogCard } from "./travel-log-card";
import { ListContainer } from "../common/list-container";
import { ListItemSkeleton } from "../common/list-skeletons";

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
            items={logs}
            loading={loading}
            emptyMessage={emptyMessage}
            layout="grid"
            skeletonCount={6}
            renderSkeleton={() => <ListItemSkeleton height="h-80" />}
            renderItem={(log) => (
                <TravelLogCard
                    key={log.id}
                    log={log}
                    showActions={showActions}
                    onEdit={onEdit}
                    onDelete={onDelete}
                />
            )}
        />
    );
}

