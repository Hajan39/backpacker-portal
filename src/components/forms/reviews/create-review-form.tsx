import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import type { CreateReviewData } from "../../../types/reviews";
import { ReviewContextType } from "../../../types/reviews";
import { createReview } from "../../../services/reviews/reviews-service";
import { useAuth } from "../../../contexts/auth/auth-context";
import { Textarea } from "../../ui/textarea";
import { ErrorMessage } from "../../common/error-message";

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
        <form onSubmit={handleSubmit} className="space-y-6">
            {/* Rating */}
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                    Rating *
                </label>
                <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                        <button
                            key={star}
                            type="button"
                            onClick={() => setFormData({ ...formData, rating: star as 1 | 3 | 2 | 4 | 5 })}
                            className={`text-4xl transition-colors ${star <= formData.rating
                                ? "text-yellow-500"
                                : "text-gray-300"
                                } hover:text-yellow-400`}
                        >
                            {star <= formData.rating ? "★" : "☆"}
                        </button>
                    ))}
                </div>
                <p className="text-sm text-gray-500 mt-1">
                    {formData.rating === 1 && "Poor"}
                    {formData.rating === 2 && "Fair"}
                    {formData.rating === 3 && "Good"}
                    {formData.rating === 4 && "Very Good"}
                    {formData.rating === 5 && "Excellent"}
                </p>
            </div>

            {/* Comment */}
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                    Comment (optional)
                </label>
                <Textarea
                    value={formData.comment || ""}
                    onChange={(e) =>
                        setFormData({ ...formData, comment: e.target.value })
                    }
                    placeholder="Share your experience..."
                    rows={4}
                />
            </div>

            {error && <ErrorMessage message={error} />}

            <div className="flex gap-3">
                <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {loading ? "Submitting..." : "Submit Review"}
                </button>
                <button
                    type="button"
                    onClick={handleCancel}
                    className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50"
                >
                    Cancel
                </button>
            </div>
        </form>
    );
}

