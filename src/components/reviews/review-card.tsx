import { Link } from "@tanstack/react-router";
import type { Review } from "@/types/reviews";
import { Badge } from "../ui/badge";
import { Card } from "../ui/card";
import { UserService } from "../../services/user/user-service";
import { useEffect, useState } from "react";
import { UserProfile } from "../../types/user";
import dayjs from "dayjs";

interface ReviewCardProps {
    review: Review;
    showReviewed?: boolean;
    showReviewer?: boolean;
    showActions?: boolean;
    onEdit?: (review: Review) => void;
    onDelete?: (review: Review) => void;
}

export function ReviewCard({
    review,
    showReviewed = true,
    showReviewer = false,
    showActions = false,
    onEdit,
    onDelete,
}: ReviewCardProps) {
    const [reviewer, setReviewer] = useState<UserProfile | null>(null);
    const [reviewed, setReviewed] = useState<UserProfile | null>(null);
    useEffect(() => {
        const load = async () => {
            if (review.reviewer_id) {
                setReviewer(await UserService.getPublicProfileByUserId(review.reviewer_id));
            }
            if (review.reviewed_id) {
                setReviewed(await UserService.getPublicProfileByUserId(review.reviewed_id));
            }
        };
        void load();
    }, [review.reviewer_id, review.reviewed_id]);
    const renderStars = (rating: number) => {
        return "★".repeat(rating) + "☆".repeat(5 - rating);
    };

    const contextBadgeColors = {
        JOB: "bg-blue-100 text-blue-800",
        LISTING: "bg-green-100 text-green-800",
        OTHER: "bg-gray-100 text-gray-800",
    };

    return (
        <Card className="p-4">
            {/* Header */}
            <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                    {showReviewer && review.reviewer_id && (
                        <Link
                            to="/users/$uid"
                            params={{ uid: review.reviewer_id }}
                            className="flex items-center gap-2 hover:text-blue-600"
                        >
                            {reviewer?.profile_picture ? (
                                <img
                                    src={reviewer?.profile_picture}
                                    alt={reviewer?.name}
                                    className="w-10 h-10 rounded-full object-cover"
                                />
                            ) : (
                                <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center">
                                    👤
                                </div>
                            )}
                            <span className="font-medium">{reviewer?.name}</span>
                        </Link>
                    )}

                    {showReviewed && reviewed && (
                        <Link
                            to="/users/$uid"
                            params={{ uid: review.reviewed_id }}
                            className="flex items-center gap-2 hover:text-blue-600"
                        >
                            {reviewed.profile_picture ? (
                                <img
                                    src={reviewed.profile_picture}
                                    alt={reviewed.name}
                                    className="w-10 h-10 rounded-full object-cover"
                                />
                            ) : (
                                <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center">
                                    👤
                                </div>
                            )}
                            <span className="font-medium">{reviewed.name}</span>
                        </Link>
                    )}
                </div>

                {review.context_type && (
                    <Badge
                        className={
                            contextBadgeColors[review.context_type as keyof typeof contextBadgeColors] ||
                            contextBadgeColors.OTHER
                        }
                    >
                        {review.context_type}
                    </Badge>
                )}
            </div>

            {/* Rating */}
            <div className="mb-3">
                <div className="text-yellow-500 text-xl">
                    {renderStars(review.rating)}
                </div>
                <div className="text-sm text-gray-500">
                    {review.created_at ? dayjs(review.created_at).format('DD.MM.YYYY') : ''}
                </div>
            </div>

            {/* Comment */}
            {review.comment && (
                <p className="text-gray-700 mb-3">{review.comment}</p>
            )}

            {/* Actions */}
            {showActions && (
                <div className="flex gap-2 pt-3 border-t">
                    {onEdit && (
                        <button
                            type="button"
                            onClick={() => onEdit(review)}
                            className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
                        >
                            Edit
                        </button>
                    )}
                    {onDelete && (
                        <button
                            type="button"
                            onClick={() => onDelete(review)}
                            className="px-3 py-1 text-sm bg-red-600 text-white rounded hover:bg-red-700"
                        >
                            Delete
                        </button>
                    )}
                </div>
            )}
        </Card>
    );
}

