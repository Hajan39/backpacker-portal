import type { Review } from "../../types/reviews";
import { ReviewCard } from "./review-card";

interface ReviewsListProps {
    reviews: Review[];
    loading?: boolean;
    emptyMessage?: string;
    showReviewed?: boolean;
    showReviewer?: boolean;
    showActions?: boolean;
    onEdit?: (review: Review) => void;
    onDelete?: (review: Review) => void;
}

export function ReviewsList({
    reviews,
    loading = false,
    emptyMessage = "No reviews yet",
    showReviewed = true,
    showReviewer = false,
    showActions = false,
    onEdit,
    onDelete,
}: ReviewsListProps) {
    if (loading) {
        return (
            <div className="space-y-4">
                {Array.from({ length: 3 }).map((_, i) => (
                    <div
                        key={i}
                        className="bg-gray-200 animate-pulse rounded-lg h-32"
                    />
                ))}
            </div>
        );
    }

    if (reviews.length === 0) {
        return (
            <div className="text-center py-12">
                <p className="text-gray-500 text-lg">{emptyMessage}</p>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {reviews.map((review) => (
                <ReviewCard
                    key={review.id}
                    review={review}
                    showReviewed={showReviewed}
                    showReviewer={showReviewer}
                    showActions={showActions}
                    onEdit={onEdit}
                    onDelete={onDelete}
                />
            ))}
        </div>
    );
}

