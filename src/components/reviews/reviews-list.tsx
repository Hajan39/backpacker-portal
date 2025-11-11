import type { Review } from "../../types/reviews";
import { ReviewCard } from "./review-card";
import { ListContainer } from "../common/list-container";
import { ListItemSkeleton } from "../common/list-skeletons";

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
    return (
        <ListContainer
            items={reviews}
            loading={loading}
            emptyMessage={emptyMessage}
            layout="list"
            skeletonCount={3}
            renderSkeleton={() => <ListItemSkeleton height="h-32" />}
            renderItem={(review) => (
                <ReviewCard
                    key={review.id}
                    review={review}
                    showReviewed={showReviewed}
                    showReviewer={showReviewer}
                    showActions={showActions}
                    onEdit={onEdit}
                    onDelete={onDelete}
                />
            )}
        />
    );
}

