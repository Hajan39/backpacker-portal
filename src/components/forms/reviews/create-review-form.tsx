import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useAuth } from "../../../contexts/auth/auth-context";
import { createReview } from "../../../services/reviews/reviews-service";
import type {
  CreateReviewData,
  ReviewContextType,
} from "../../../types/reviews";
import { ErrorMessage } from "../../common/error-message";
import { Textarea } from "../../ui/textarea";

interface CreateReviewFormProps {
  reviewedUserId: string;
  contextType?: ReviewContextType;
  contextId?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export function CreateReviewForm({
  reviewedUserId,
  contextType,
  contextId,
  onSuccess,
  onCancel,
}: CreateReviewFormProps) {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState<CreateReviewData>({
    reviewer_id: currentUser?.id || "",
    reviewed_id: reviewedUserId,
    rating: 5,
    comment: "",
    context_type: contextType,
    context_id: contextId,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentUser) {
      setError("You must be logged in to leave a review");
      return;
    }

    if (currentUser.id === reviewedUserId) {
      setError("You cannot review yourself");
      return;
    }

    if (formData.rating < 1 || formData.rating > 5) {
      setError("Rating must be between 1 and 5");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await createReview({
        ...formData,
        reviewer_id: currentUser.id,
      });

      onSuccess?.();
      navigate({ to: "/users/$uid", params: { uid: reviewedUserId } });
    } catch (err) {
      console.error("Error creating review:", err);
      setError(err instanceof Error ? err.message : "Failed to create review");
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    if (onCancel) {
      onCancel();
    } else {
      navigate({ to: "/users/$uid", params: { uid: reviewedUserId } });
    }
  };

  return (
    <form className="space-y-6" onSubmit={handleSubmit}>
      {/* Rating */}
      <div>
        <label className="mb-2 block font-medium text-gray-700 text-sm">
          Rating *
        </label>
        <div className="flex gap-2">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              className={`text-4xl transition-colors ${
                star <= formData.rating ? "text-yellow-500" : "text-gray-300"
              } hover:text-yellow-400`}
              key={star}
              onClick={() =>
                setFormData({ ...formData, rating: star as 1 | 3 | 2 | 4 | 5 })
              }
              type="button"
            >
              {star <= formData.rating ? "★" : "☆"}
            </button>
          ))}
        </div>
        <p className="mt-1 text-gray-500 text-sm">
          {formData.rating === 1 && "Poor"}
          {formData.rating === 2 && "Fair"}
          {formData.rating === 3 && "Good"}
          {formData.rating === 4 && "Very Good"}
          {formData.rating === 5 && "Excellent"}
        </p>
      </div>

      {/* Comment */}
      <div>
        <label className="mb-1 block font-medium text-gray-700 text-sm">
          Comment (optional)
        </label>
        <Textarea
          onChange={(e) =>
            setFormData({ ...formData, comment: e.target.value })
          }
          placeholder="Share your experience..."
          rows={4}
          value={formData.comment || ""}
        />
      </div>

      {error && <ErrorMessage message={error} />}

      <div className="flex gap-3">
        <button
          className="flex-1 rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={loading}
          type="submit"
        >
          {loading ? "Submitting..." : "Submit Review"}
        </button>
        <button
          className="rounded border border-gray-300 px-4 py-2 hover:bg-gray-50"
          onClick={handleCancel}
          type="button"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
