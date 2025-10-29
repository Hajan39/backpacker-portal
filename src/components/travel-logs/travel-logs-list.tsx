import type { TravelLog } from "../../types/travel-logs";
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
    if (loading) {
        return (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                    <div
                        key={i}
                        className="bg-gray-200 animate-pulse rounded-lg h-80"
                    />
                ))}
            </div>
        );
    }

    if (logs.length === 0) {
        return (
            <div className="text-center py-12">
                <p className="text-gray-500 text-lg">{emptyMessage}</p>
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {logs.map((log) => (
                <TravelLogCard
                    key={log.id}
                    log={log}
                    showActions={showActions}
                    onEdit={onEdit}
                    onDelete={onDelete}
                />
            ))}
        </div>
    );
}

