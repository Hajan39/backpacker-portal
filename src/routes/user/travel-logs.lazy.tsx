import { createLazyFileRoute, useNavigate } from "@tanstack/react-router";
import { useAuth } from "../../contexts/auth/auth-context";
import { TravelLogsList } from "../../components/travel-logs/travel-logs-list";
import {
    getMyTravelLogs,
    deleteTravelLog,
} from "../../services/travel-logs/travel-logs-service";
import type { TravelLog } from "../../types/travel-logs";
import { useState, useEffect } from "react";
import { Button } from "../../components/ui/button";
import { Plus } from "lucide-react";

function MyTravelLogsPage() {
    const navigate = useNavigate();
    const { currentUser } = useAuth();
    const [logs, setLogs] = useState<TravelLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const loadLogs = async () => {
            if (!currentUser) {
                setLoading(false);
                return;
            }

            try {
                const data = await getMyTravelLogs(currentUser.id);
                setLogs(data);
            } catch (err) {
                console.error("Error loading travel logs:", err);
                setError(
                    err instanceof Error ? err.message : "Failed to load travel logs"
                );
            } finally {
                setLoading(false);
            }
        };

        loadLogs();
    }, [currentUser]);

    const handleEdit = (log: TravelLog) => {
        // Navigate to edit page (we'll create this route next)
        navigate({ to: "/travel-logs/$logId", params: { logId: log.id } });
    };

    const handleDelete = async (log: TravelLog) => {
        if (!window.confirm("Are you sure you want to delete this travel log?")) {
            return;
        }

        try {
            await deleteTravelLog(log.id);
            setLogs((prev) => prev.filter((l) => l.id !== log.id));
        } catch (err) {
            console.error("Error deleting travel log:", err);
            alert(
                err instanceof Error ? err.message : "Failed to delete travel log"
            );
        }
    };

    if (!currentUser) {
        return (
            <div className="min-h-screen bg-gray-50 py-12">
                <div className="mx-auto max-w-7xl px-4">
                    <p className="text-center text-gray-500">
                        Please log in to view your travel stories
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 py-8">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                {/* Header */}
                <div className="mb-8 flex items-center justify-between">
                    <h1 className="font-bold text-3xl text-gray-900">My Travel Stories</h1>
                    <Button
                        onClick={() => navigate({ to: "/travel-logs/create" })}
                        className="flex items-center gap-2"
                    >
                        <Plus className="h-5 w-5" />
                        Share Story
                    </Button>
                </div>

                {error && (
                    <div className="mb-4 rounded-lg bg-red-50 p-4 text-red-800">
                        {error}
                    </div>
                )}

                <TravelLogsList
                    logs={logs}
                    loading={loading}
                    emptyMessage="You haven't shared any travel stories yet. Share your first adventure!"
                    showActions
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                />
            </div>
        </div>
    );
}

export const Route = createLazyFileRoute("/user/travel-logs")({
    component: MyTravelLogsPage,
});

