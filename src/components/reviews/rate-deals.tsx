import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/auth/auth-context";
import { usePerson } from "@/hooks/use-person";
import { getMyTransfers } from "@/services/listings/listings-service";
import { getMyRentals } from "@/services/rentals/rentals-service";
import { type Deal, dealsToRate } from "@/services/reviews/deals-to-rate";
import { ReviewsService } from "@/services/reviews/reviews-service";
import type { Rating } from "@/types/reviews";

const RATINGS: Rating[] = [1, 2, 3, 4, 5];
const MAX_COMMENT = 1000;
const MAX_REVIEWS = 200;

async function loadDeals(userId: string): Promise<Deal[]> {
  const [transfers, rentals, written] = await Promise.all([
    getMyTransfers(userId),
    getMyRentals(userId),
    ReviewsService.getReviewsByUser(userId, MAX_REVIEWS),
  ]);
  return dealsToRate(userId, transfers, rentals, written);
}

function RateDeal({ deal, userId }: { deal: Deal; userId: string }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const commentId = useId();
  const [rating, setRating] = useState<Rating | null>(null);
  const [comment, setComment] = useState("");
  const { currentUser } = useAuth();
  const { person, name } = usePerson(deal.otherId);
  // "How did it go with a member?" cannot be said in every language.
  const nameless =
    person !== undefined && !(person?.display_name || person?.name);

  const send = useMutation({
    mutationFn: (stars: Rating) =>
      ReviewsService.createReview(
        {
          reviewer_id: userId,
          reviewed_id: deal.otherId,
          rating: stars,
          comment: comment.trim() || null,
          context_type: deal.type,
          context_id: deal.contextId,
        },
        currentUser
      ),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["deals-to-rate"] }),
  });

  return (
    <Card>
      <CardContent className="space-y-3">
        <fieldset>
          <legend className="font-semibold text-foreground">
            {nameless
              ? t("reviews.rateNameless")
              : t("reviews.rate", {
                  defaultValue: "How did it go with {{name}}?",
                  name,
                  interpolation: { escapeValue: false },
                })}
          </legend>
          <p className="text-muted-foreground text-sm">
            {t(
              "reviews.rateHint",
              "Your rating is public and helps others decide."
            )}
          </p>
          <div className="mt-2 flex">
            {RATINGS.map((stars) => (
              <button
                aria-label={t("reviews.stars", {
                  defaultValue: "{{rating}} out of 5 stars",
                  rating: stars,
                })}
                aria-pressed={rating === stars}
                className="flex min-h-11 min-w-11 items-center justify-center"
                key={stars}
                onClick={() => setRating(stars)}
                type="button"
              >
                <Star
                  aria-hidden
                  className={`h-7 w-7 ${rating && stars <= rating ? "fill-accent text-accent" : "text-muted-foreground"}`}
                />
              </button>
            ))}
          </div>
        </fieldset>
        {rating && (
          <>
            <Label help="rating.comment" htmlFor={commentId}>
              {t("reviews.comment", "Comment (optional)")}
            </Label>
            <Textarea
              id={commentId}
              maxLength={MAX_COMMENT}
              onChange={(event) => setComment(event.target.value)}
              rows={3}
              value={comment}
            />
            {send.isError && (
              <p className="text-danger text-sm" role="alert">
                {t(
                  "listings.counter.failed",
                  "That did not work. Please try again."
                )}
              </p>
            )}
            <Button
              disabled={send.isPending}
              onClick={() => send.mutate(rating)}
              type="button"
            >
              {t("reviews.send", "Send rating")}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}

/** Asks both sides of a finished sale or loan how it went. */
export function RateDeals({ contextId }: { contextId?: string }) {
  const { currentUser, isSessionReady } = useAuth();
  const userId = currentUser?.id;
  const { data: all = [] } = useQuery({
    queryKey: ["deals-to-rate", userId],
    queryFn: () => loadDeals(userId as string),
    enabled: isSessionReady && Boolean(userId),
  });
  const deals = contextId
    ? all.filter((deal) => deal.contextId === contextId)
    : all;
  if (!userId || deals.length === 0) {
    return null;
  }
  return (
    <div className="mb-6 space-y-4">
      {deals.map((deal) => (
        <RateDeal
          deal={deal}
          key={`${deal.contextId}-${deal.otherId}`}
          userId={userId}
        />
      ))}
    </div>
  );
}
