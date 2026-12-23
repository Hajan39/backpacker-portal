import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Card, CardContent } from "@/components/ui/card";
import { ReviewsService } from "@/services/reviews/reviews-service";

const SHOWN = 100;

/**
 * What others say about a member. `summary` is one line for tight places.
 * Renders nothing before the first rating.
 */
export function MemberRating({
  userId,
  summary = false,
}: {
  userId: string;
  summary?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage;
  const { data: reviews = [] } = useQuery({
    queryKey: ["reviews", userId],
    queryFn: () => ReviewsService.getReviewsForUser(userId, SHOWN),
  });
  if (reviews.length === 0) {
    return null;
  }

  const average =
    reviews.reduce((sum, { rating }) => sum + rating, 0) / reviews.length;
  const line = t("reviews.average", {
    defaultValue: "{{rating}} ★ from {{total}} ratings",
    rating: average.toLocaleString(locale, { maximumFractionDigits: 1 }),
    total: reviews.length,
  });
  if (summary) {
    return <span className="text-gray-600 text-sm">{line}</span>;
  }

  return (
    <Card>
      <CardContent className="space-y-4 pt-6">
        <h2 className="font-semibold text-gray-900 text-lg">
          {t("reviews.title", "Ratings from other members")}
        </h2>
        <p className="text-gray-700">{line}</p>
        <ul className="space-y-3">
          {reviews.map((review) => (
            <li className="border-gray-100 border-t pt-3" key={review.id}>
              <span
                aria-label={t("reviews.stars", {
                  defaultValue: "{{rating}} out of 5 stars",
                  rating: review.rating,
                })}
                className="text-amber-600"
                role="img"
              >
                {"★".repeat(review.rating)}
              </span>{" "}
              <time className="text-gray-500 text-xs">
                {new Date(review.created_at ?? "").toLocaleDateString(locale)}
              </time>
              {review.comment && (
                <p className="wrap-anywhere text-gray-700">{review.comment}</p>
              )}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
