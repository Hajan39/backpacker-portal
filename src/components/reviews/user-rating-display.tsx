import type { UserRatingSummary } from "../../types/reviews";

interface UserRatingDisplayProps {
    ratingSummary: UserRatingSummary;
    showDistribution?: boolean;
}

export function UserRatingDisplay({
    ratingSummary,
    showDistribution = false,
}: UserRatingDisplayProps) {
    const { average_rating, review_count, rating_distribution } = ratingSummary;

    const renderStars = (rating: number) => {
        const fullStars = Math.floor(rating);
        const hasHalfStar = rating % 1 >= 0.5;
        const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);

        return (
            <>
                {"★".repeat(fullStars)}
                {hasHalfStar && "⯨"}
                {"☆".repeat(emptyStars)}
            </>
        );
    };

    if (!average_rating || review_count === 0) {
        return (
            <div className="text-gray-500 text-sm">
                No reviews yet
            </div>
        );
    }

    return (
        <div className="space-y-3">
            {/* Overall Rating */}
            <div className="flex items-center gap-3">
                <div className="text-3xl font-bold text-yellow-500">
                    {average_rating.toFixed(1)}
                </div>
                <div>
                    <div className="text-yellow-500 text-xl">
                        {renderStars(average_rating)}
                    </div>
                    <div className="text-sm text-gray-500">
                        {review_count} review{review_count !== 1 ? "s" : ""}
                    </div>
                </div>
            </div>

            {/* Rating Distribution */}
            {showDistribution && rating_distribution && (
                <div className="space-y-1">
                    {[5, 4, 3, 2, 1].map((rating) => {
                        const count = rating_distribution[rating as keyof typeof rating_distribution] || 0;
                        const percentage =
                            review_count > 0 ? (count / review_count) * 100 : 0;

                        return (
                            <div key={rating} className="flex items-center gap-2 text-sm">
                                <span className="w-12 text-gray-600">{rating} ★</span>
                                <div className="flex-1 bg-gray-200 rounded-full h-2 overflow-hidden">
                                    <div
                                        className="bg-yellow-500 h-full transition-all"
                                        style={{ width: `${percentage}%` }}
                                    />
                                </div>
                                <span className="w-12 text-right text-gray-600">{count}</span>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

