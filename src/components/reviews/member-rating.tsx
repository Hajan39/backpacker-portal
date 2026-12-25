import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ReportButton } from "@/components/trust/report-button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/contexts/auth/auth-context";
import {
  getMemberReviews,
  getMemberTrust,
} from "@/services/trust/trust-service";

/** The average in one line. Renders nothing before the first rating. */
export function MemberRatingLine({ userId }: { userId: string }) {
  const { t, i18n } = useTranslation();
  const { data } = useQuery({
    queryKey: ["member-trust", userId],
    queryFn: () => getMemberTrust(userId),
  });
  if (!data?.rating_count) {
    return null;
  }
  return (
    <span className="text-gray-600 text-sm">
      {t("reviews.average", {
        defaultValue: "{{rating}} ★ from {{total}} ratings",
        rating: data.rating?.toLocaleString(i18n.resolvedLanguage),
        total: data.rating_count,
      })}
    </span>
  );
}

function Breakdown({ stars }: { stars: number[] }) {
  const { t } = useTranslation("trust");
  const most = Math.max(...stars, 1);
  return (
    <ul className="max-w-sm space-y-1">
      {[5, 4, 3, 2, 1].map((n) => (
        <li className="flex items-center gap-3 text-gray-700 text-sm" key={n}>
          <span className="w-14 shrink-0 tabular-nums">
            {t("ratings.row", { stars: n, total: stars[n - 1] })}
          </span>
          <span aria-hidden className="h-2 flex-1 rounded-full bg-gray-100">
            <span
              className="block h-2 rounded-full bg-amber-500"
              style={{ width: `${(100 * stars[n - 1]) / most}%` }}
            />
          </span>
        </li>
      ))}
    </ul>
  );
}

/** What others say about a member after a finished sale or loan. */
export function MemberRating({ userId }: { userId: string }) {
  const { t, i18n } = useTranslation(["trust", "translation"]);
  const { currentUser } = useAuth();
  const locale = i18n.resolvedLanguage;
  const { data: trust } = useQuery({
    queryKey: ["member-trust", userId],
    queryFn: () => getMemberTrust(userId),
  });
  const { data: reviews = [] } = useQuery({
    queryKey: ["reviews", userId],
    queryFn: () => getMemberReviews(userId),
  });
  if (reviews.length === 0) {
    return null;
  }
  return (
    <Card>
      <CardContent className="space-y-4 pt-6">
        <h2 className="font-semibold text-gray-900 text-lg">
          {t("translation:reviews.title")}
        </h2>
        {trust && <Breakdown stars={trust.stars} />}
        <ul className="space-y-3">
          {reviews.map((review) => (
            <li
              className="border-gray-100 border-t pt-3"
              data-testid="member-review"
              key={review.id}
            >
              <span
                aria-label={t("translation:reviews.stars", {
                  rating: review.rating,
                })}
                className="text-amber-600"
                role="img"
              >
                {"★".repeat(review.rating)}
              </span>{" "}
              <span className="text-gray-600 text-xs">
                {t(
                  review.deal === "rental"
                    ? "trust:ratings.rental"
                    : "trust:ratings.sale"
                )}
                {" · "}
                <time dateTime={review.created_at}>
                  {new Date(review.created_at).toLocaleDateString(locale)}
                </time>
              </span>
              {review.comment && (
                <p className="wrap-anywhere text-gray-700">{review.comment}</p>
              )}
              {currentUser && (
                <ReportButton id={review.id} type="member_review" />
              )}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
