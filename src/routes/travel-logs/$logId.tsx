import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useAuth } from "../../contexts/auth/auth-context";
import { getTravelLogById } from "../../services/travel-logs/travel-logs-service";
import type { TravelLog } from "../../types/travel-logs";
import { TravelLogVisibility } from "../../types/travel-logs";
import { useState, useEffect } from "react";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { ArrowLeft } from "lucide-react";
import dayjs from "dayjs";

function TravelLogDetailPage() {
    const navigate = useNavigate();
    const { currentUser } = useAuth();
    const { logId } = Route.useParams();
    const [log, setLog] = useState<TravelLog | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const loadLog = async () => {
            try {
                const data = await getTravelLogById(logId);
                if (!data) {
                    setError("Travel log not found");
                    return;
                }
                setLog(data);
            } catch (err) {
                console.error("Error loading travel log:", err);
                setError(
                    err instanceof Error ? err.message : "Failed to load travel log"
                );
            } finally {
                setLoading(false);
            }
        };

        loadLog();
    }, [logId]);

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 py-8 flex items-center justify-center">
                <p className="text-gray-500">Loading...</p>
            </div>
        );
    }

    if (error || !log) {
        return (
            <div className="min-h-screen bg-gray-50 py-8">
                <div className="mx-auto max-w-4xl px-4">
                    <div className="bg-red-50 rounded-lg p-4 text-red-800">
                        {error || "Travel log not found"}
                    </div>
                </div>
            </div>
        );
    }

    const isOwner = currentUser?.id === log.user_id;

    return (
        <div className="min-h-screen bg-gray-50 py-8">
            <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
                {/* Back Button */}
                <Button
                    variant="ghost"
                    onClick={() => navigate({ to: "/travel-logs" })}
                    className="mb-4 flex items-center gap-2"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Back to Stories
                </Button>

                {/* Main Content */}
                <div className="bg-white rounded-lg shadow overflow-hidden">
                    {/* Header Image */}
                    {log.photos && log.photos.length > 0 && (
                        <div className="aspect-video bg-gray-200">
                            <img
                                src={log.photos[0]}
                                alt={log.title}
                                className="w-full h-full object-cover"
                            />
                        </div>
                    )}

                    <div className="p-6">
                        {/* Title & Meta */}
                        <div className="flex items-start justify-between mb-4">
                            <div>
                                <h1 className="font-bold text-3xl text-gray-900 mb-2">
                                    {log.title}
                                </h1>
                                <div className="flex items-center gap-3 text-sm text-gray-500">
                                    {log.location && <span>📍 {log.location}</span>}
                                    <span>
                                        📅 {log.created_at ? dayjs(log.created_at).format('DD.MM.YYYY HH:mm') : ''}
                                    </span>
                                    <Badge
                                        className={
                                            log.visibility === TravelLogVisibility.PUBLIC
                                                ? "bg-green-100 text-green-800"
                                                : "bg-gray-100 text-gray-800"
                                        }
                                    >
                                        {log.visibility === TravelLogVisibility.PUBLIC
                                            ? "🌍 Public"
                                            : "🔒 Private"}
                                    </Badge>
                                </div>
                            </div>

                            {isOwner && (
                                <Button
                                    onClick={() =>
                                        navigate({ to: "/user/travel-logs" })
                                    }
                                >
                                    Edit
                                </Button>
                            )}
                        </div>

                        {/* Content */}
                        <div className="prose max-w-none">
                            <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">
                                {log.content}
                            </p>
                        </div>

                        {/* Photo Gallery */}
                        {log.photos && log.photos.length > 1 && (
                            <div className="mt-6">
                                <h3 className="font-semibold text-lg mb-3">Photos</h3>
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                    {log.photos.slice(1).map((photo, index) => (
                                        <img
                                            key={index}
                                            src={photo}
                                            alt={`${log.title} - ${index + 2}`}
                                            className="rounded-lg object-cover aspect-square"
                                        />
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Author */}
                        <div className="mt-6 pt-6 border-t">
                            <h3 className="font-semibold text-lg mb-2">Author</h3>
                            <Link
                                to="/users/$uid"
                                params={{ uid: log.user_id }}
                                className="text-blue-600 hover:underline"
                            >
                                View Author Profile
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export const Route = createFileRoute("/travel-logs/$logId")({
    component: TravelLogDetailPage,
});

