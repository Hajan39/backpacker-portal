import { createLazyFileRoute, useNavigate } from "@tanstack/react-router";
import { useAuth } from "../../contexts/auth/auth-context";
import { TravelLogsList } from "../../components/travel-logs/travel-logs-list";
import { getPublicTravelLogs } from "../../services/travel-logs/travel-logs-service";
import type { TravelLog } from "../../types/travel-logs";
import { useState, useEffect } from "react";
import { Button } from "../../components/ui/button";
import { Plus } from "lucide-react";

function TravelLogsPage() {
    const navigate = useNavigate();
    const { currentUser } = useAuth();
    const [logs, setLogs] = useState<TravelLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const loadLogs = async () => {
            try {
                const data = await getPublicTravelLogs();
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
    }, []);

    return (
        <div className="min-h-screen bg-gray-50 py-8">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                {/* Header */}
                <div className="mb-8 flex items-center justify-between">
                    <div>
                        <h1 className="font-bold text-3xl text-gray-900 mb-2">
                            Travel Stories
                        </h1>
                        <p className="text-gray-600">
                            Explore adventures and experiences from travelers around the world
                        </p>
                    </div>
                    {currentUser && (
                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                onClick={() => navigate({ to: "/user/travel-logs" })}
                            >
                                My Stories
                            </Button>
                            <Button
                                onClick={() => navigate({ to: "/travel-logs/create" })}
                                className="flex items-center gap-2"
                            >
                                <Plus className="h-5 w-5" />
                                Share Story
                            </Button>
                        </div>
                    )}
                </div>

                {error && (
                    <div className="mb-4 rounded-lg bg-red-50 p-4 text-red-800">
                        {error}
                    </div>
                )}

                <TravelLogsList
                    logs={logs}
                    loading={loading}
                    emptyMessage="No public travel stories yet. Be the first to share!"
                />
            </div>
        </div>
    );
}

export const Route = createLazyFileRoute("/travel-logs/")({
    component: TravelLogsPage,
});

