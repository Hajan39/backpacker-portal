import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/auth/auth-context";
import { getMyTransfers } from "@/services/listings/listings-service";
import { ReviewsService } from "@/services/reviews/reviews-service";
import { UserService } from "@/services/user/user-service";
import type { ListingTransfer } from "@/types/listings";
import type { Rating } from "@/types/reviews";

const RATINGS: Rating[] = [1, 2, 3, 4, 5];
const MAX_COMMENT = 1000;
const ASK_FOR_MS = 60 * 86_400_000;
const MAX_REVIEWS = 200;

type Deal = { transfer: ListingTransfer; otherId: string };

async function dealsToRate(userId: string): Promise<Deal[]> {
  const [transfers, written] = await Promise.all([
    getMyTransfers(userId),
    ReviewsService.getReviewsByUser(userId, MAX_REVIEWS),
  ]);
  const rated = new Set(
    written.map((review) => `${review.context_id} ${review.reviewed_id}`)
  );
  return transfers
    .filter(
      ({ status, completed_at: at }) =>
        status === "completed" &&
        at !== null &&
        Date.now() - Date.parse(at) < ASK_FOR_MS
    )
    .map((transfer) => ({
      transfer,
      otherId:
        transfer.buyer_id === userId ? transfer.seller_id : transfer.buyer_id,
    }))
    .filter(
      ({ transfer, otherId }) => !rated.has(`${transfer.listing_id} ${otherId}`)
    );
}

function RateDeal({ deal, userId }: { deal: Deal; userId: string }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const commentId = useId();
  const [rating, setRating] = useState<Rating | null>(null);
  const [comment, setComment] = useState("");
  const { currentUser } = useAuth();
  const { data: other } = useQuery({
    queryKey: ["participant", deal.otherId],
    queryFn: () => UserService.getProfile(deal.otherId),
  });

  const send = useMutation({
    mutationFn: (stars: Rating) =>
      ReviewsService.createReview(
        {
          reviewer_id: userId,
          reviewed_id: deal.otherId,
          rating: stars,
          comment: comment.trim() || null,
          context_type: "LISTING",
          context_id: deal.transfer.listing_id,
        },
        currentUser
      ),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["deals-to-rate"] }),
  });

  return (
    <Card>
      <CardContent className="space-y-3 pt-6">
        <fieldset>
          <legend className="font-semibold text-gray-900">
            {t("reviews.rate", {
              defaultValue: "How did it go with {{name}}?",
              name: other?.display_name || other?.name || "…",
              interpolation: { escapeValue: false },
            })}
          </legend>
          <p className="text-gray-600 text-sm">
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
                  className={`h-7 w-7 ${rating && stars <= rating ? "fill-amber-400 text-amber-500" : "text-gray-400"}`}
                />
              </button>
            ))}
          </div>
        </fieldset>
        {rating && (
          <>
            <label className="block text-sm" htmlFor={commentId}>
              {t("reviews.comment", "Comment (optional)")}
            </label>
            <Textarea
              id={commentId}
              maxLength={MAX_COMMENT}
              onChange={(event) => setComment(event.target.value)}
              rows={3}
              value={comment}
            />
            {send.isError && (
              <p className="text-red-700 text-sm" role="alert">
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

/** Asks both sides of a finished sale how it went. */
export function RateDeals({ listingId }: { listingId?: string }) {
  const { currentUser, isSessionReady } = useAuth();
  const userId = currentUser?.id;
  const { data: all = [] } = useQuery({
    queryKey: ["deals-to-rate", userId],
    queryFn: () => dealsToRate(userId as string),
    enabled: isSessionReady && Boolean(userId),
  });
  const deals = listingId
    ? all.filter(({ transfer }) => transfer.listing_id === listingId)
    : all;
  if (!userId || deals.length === 0) {
    return null;
  }
  return (
    <div className="mb-6 space-y-4">
      {deals.map((deal) => (
        <RateDeal deal={deal} key={deal.transfer.id} userId={userId} />
      ))}
    </div>
  );
}
