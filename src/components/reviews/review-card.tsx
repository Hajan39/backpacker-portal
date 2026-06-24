import { Link } from "@tanstack/react-router";
import dayjs from "dayjs";
import { useEffect, useState } from "react";
import type { Review } from "@/types/reviews";
import { UserService } from "../../services/user/user-service";
import type { UserProfile } from "../../types/user";
import { Badge } from "../ui/badge";
import { Card } from "../ui/card";

type ReviewCardProps = {
  review: Review;
  showReviewed?: boolean;
  showReviewer?: boolean;
  showActions?: boolean;
  onEdit?: (review: Review) => void;
  onDelete?: (review: Review) => void;
};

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
        setReviewer(
          await UserService.getPublicProfileByUserId(review.reviewer_id)
        );
      }
      if (review.reviewed_id) {
        setReviewed(
          await UserService.getPublicProfileByUserId(review.reviewed_id)
        );
      }
    };
    void load();
  }, [review.reviewer_id, review.reviewed_id]);
  const renderStars = (rating: number) =>
    "★".repeat(rating) + "☆".repeat(5 - rating);

  const contextBadgeColors = {
    JOB: "bg-blue-100 text-blue-800",
    LISTING: "bg-green-100 text-green-800",
    OTHER: "bg-gray-100 text-gray-800",
  };

  return (
    <Card className="p-4">
      {/* Header */}
      <div className="mb-3 flex items-start justify-between">
        <div className="flex items-center gap-3">
          {showReviewer && review.reviewer_id && (
            <Link
              className="flex items-center gap-2 hover:text-blue-600"
              params={{ uid: review.reviewer_id }}
              to="/users/$uid"
            >
              {reviewer?.profile_picture ? (
                // biome-ignore lint/correctness/useImageSize: dynamic user avatar
                <img
                  alt={reviewer?.name}
                  className="h-10 w-10 rounded-full object-cover"
                  loading="lazy"
                  src={reviewer?.profile_picture}
                />
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-300">
                  👤
                </div>
              )}
              <span className="font-medium">{reviewer?.name}</span>
            </Link>
          )}

          {showReviewed && reviewed && (
            <Link
              className="flex items-center gap-2 hover:text-blue-600"
              params={{ uid: review.reviewed_id }}
              to="/users/$uid"
            >
              {reviewed.profile_picture ? (
                // biome-ignore lint/correctness/useImageSize: dynamic user avatar
                <img
                  alt={reviewed.name}
                  className="h-10 w-10 rounded-full object-cover"
                  loading="lazy"
                  src={reviewed.profile_picture}
                />
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-300">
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
              contextBadgeColors[
                review.context_type as keyof typeof contextBadgeColors
              ] || contextBadgeColors.OTHER
            }
          >
            {review.context_type}
          </Badge>
        )}
      </div>

      {/* Rating */}
      <div className="mb-3">
        <div className="text-xl text-yellow-500">
          {renderStars(review.rating)}
        </div>
        <div className="text-gray-500 text-sm">
          {review.created_at
            ? dayjs(review.created_at).format("DD.MM.YYYY")
            : ""}
        </div>
      </div>

      {/* Comment */}
      {review.comment && <p className="mb-3 text-gray-700">{review.comment}</p>}

      {/* Actions */}
      {showActions && (
        <div className="flex gap-2 border-t pt-3">
          {onEdit && (
            <button
              className="rounded bg-blue-600 px-3 py-1 text-sm text-white hover:bg-blue-700"
              onClick={() => onEdit(review)}
              type="button"
            >
              Edit
            </button>
          )}
          {onDelete && (
            <button
              className="rounded bg-red-600 px-3 py-1 text-sm text-white hover:bg-red-700"
              onClick={() => onDelete(review)}
              type="button"
            >
              Delete
            </button>
          )}
        </div>
      )}
    </Card>
  );
}
