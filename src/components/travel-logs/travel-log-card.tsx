import { Link } from "@tanstack/react-router";
import type { TravelLog } from "../../types/travel-logs";
import { TravelLogVisibility } from "../../types/travel-logs";
import { Badge } from "../ui/badge";
import { Card } from "../ui/card";
import dayjs from "dayjs";

interface TravelLogCardProps {
    log: TravelLog;
    showActions?: boolean;
    onEdit?: (log: TravelLog) => void;
    onDelete?: (log: TravelLog) => void;
}

export function TravelLogCard({
    log,
    showActions = false,
    onEdit,
    onDelete,
}: TravelLogCardProps) {
    const firstPhoto = log.photos?.[0];

    return (
        <Card className="overflow-hidden hover:shadow-lg transition-shadow">
            {/* Image */}
            <div className="aspect-video bg-gray-200 relative">
                {firstPhoto ? (
                    <img
                        src={firstPhoto}
                        alt={log.title}
                        className="w-full h-full object-cover"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400">
                        📝 No photo
                    </div>
                )}

                {/* Visibility Badge */}
                <div className="absolute top-2 right-2">
                    <Badge
                        className={
                            log.visibility === TravelLogVisibility.PUBLIC
                                ? "bg-green-100 text-green-800"
                                : "bg-gray-100 text-gray-800"
                        }
                    >
                        {log.visibility === TravelLogVisibility.PUBLIC ? "🌍 Public" : "🔒 Private"}
                    </Badge>
                </div>
            </div>

            {/* Content */}
            <div className="p-4">
                {/* Title */}
                <h3 className="font-semibold text-lg mb-2 line-clamp-1">
                    {log.title}
                </h3>

                {/* Location */}
                {log.location && (
                    <p className="text-sm text-gray-500 mb-2">📍 {log.location}</p>
                )}

                {/* Content Preview */}
                {log.content && (
                    <p className="text-sm text-gray-600 line-clamp-3 mb-3">
                        {log.content}
                    </p>
                )}

                {/* Date */}
                <p className="text-xs text-gray-500 mb-3">
                    📅 {log.created_at ? dayjs(log.created_at).format('DD.MM.YYYY') : ''}
                </p>

                {/* Actions */}
                {showActions ? (
                    <div className="flex gap-2">
                        {onEdit && (
                            <button
                                type="button"
                                onClick={() => onEdit(log)}
                                className="flex-1 px-3 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
                            >
                                Edit
                            </button>
                        )}
                        {onDelete && (
                            <button
                                type="button"
                                onClick={() => onDelete(log)}
                                className="px-3 py-2 text-sm bg-red-600 text-white rounded hover:bg-red-700"
                            >
                                Delete
                            </button>
                        )}
                    </div>
                ) : (
                    <Link
                        to="/travel-logs/$logId"
                        params={{ logId: log.id }}
                        className="block text-center px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                    >
                        Read More
                    </Link>
                )}
            </div>
        </Card>
    );
}

