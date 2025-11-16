import type { Review } from "../../types/reviews";
import { ListContainer } from "../common/list-container";
import { ListItemSkeleton } from "../common/list-skeletons";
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
  return (
    <ListContainer
      emptyMessage={emptyMessage}
      items={reviews}
      layout="list"
      loading={loading}
      renderItem={(review) => (
        <ReviewCard
          key={review.id}
          onDelete={onDelete}
          onEdit={onEdit}
          review={review}
          showActions={showActions}
          showReviewed={showReviewed}
          showReviewer={showReviewer}
        />
      )}
      renderSkeleton={() => <ListItemSkeleton height="h-32" />}
      skeletonCount={3}
    />
  );
}
