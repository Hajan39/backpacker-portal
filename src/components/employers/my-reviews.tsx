import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  deleteReview,
  listOwnReviews,
  type OwnReview,
} from "@/services/employers/employers-service";
import { showError, showSuccess } from "@/utils/toast";

const STATUS_STYLE: Record<string, string> = {
  pending: "bg-warning-soft text-warning",
  approved: "bg-success-soft text-success",
  rejected: "bg-danger-soft text-danger",
};

/** What the signed-in member wrote, and what became of it. */
export function MyReviews({ userId }: { userId: string }) {
  const { t } = useTranslation("employers");
  const queryClient = useQueryClient();
  const [toDelete, setToDelete] = useState<OwnReview | null>(null);
  const {
    data: reviews = [],
    isError,
    refetch,
  } = useQuery({
    queryKey: ["employer-own-reviews", userId],
    queryFn: () => listOwnReviews(userId),
  });
  const remove = useMutation({
    mutationFn: deleteReview,
    onSuccess: () => {
      showSuccess(t("mine.deleted"));
      for (const key of [
        "employer-own-reviews",
        "employers",
        "employer",
        "employer-reviews",
      ]) {
        void queryClient.invalidateQueries({ queryKey: [key] });
      }
    },
    onError: () => showError(t("errors.delete")),
  });

  if (isError) {
    return (
      <p className="mb-6 text-danger" role="alert">
        {t("errors.load")}{" "}
        <Button onClick={() => void refetch()} variant="outline">
          {t("translation:common.retry")}
        </Button>
      </p>
    );
  }
  if (reviews.length === 0) {
    return null;
  }
  return (
    <section aria-labelledby="my-employer-reviews" className="mb-8">
      <h2
        className="mb-3 font-semibold text-foreground text-xl"
        id="my-employer-reviews"
      >
        {t("mine.title")}
      </h2>
      <ul className="space-y-3">
        {reviews.map((review) => (
          <li key={review.id}>
            <Card className="gap-2 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="min-w-0 break-words font-medium">
                  {review.employers?.name}, {review.employers?.town}
                </p>
                <span
                  className={`rounded-full px-3 py-1 font-medium text-sm ${STATUS_STYLE[review.status] ?? ""}`}
                >
                  {t(`mine.${review.status}`)}
                </span>
              </div>
              {review.status === "rejected" && review.moderator_reason && (
                <p className="break-words text-foreground text-sm">
                  {t("mine.reason", { reason: review.moderator_reason })}
                </p>
              )}
              <p className="line-clamp-3 break-words text-muted-foreground text-sm">
                {review.text}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline">
                  <Link search={{ review: review.id }} to="/employers/review">
                    {t("mine.edit")}
                  </Link>
                </Button>
                <Button
                  onClick={() => setToDelete(review)}
                  type="button"
                  variant="destructive"
                >
                  {t("mine.delete")}
                </Button>
                {review.status === "approved" && review.employers && (
                  <Button asChild variant="ghost">
                    <Link
                      params={{ slug: review.employers.slug }}
                      to="/employers/$slug"
                    >
                      {t("mine.view")}
                    </Link>
                  </Button>
                )}
              </div>
            </Card>
          </li>
        ))}
      </ul>
      <ConfirmDialog
        confirmLabel={t("mine.delete")}
        description={t("mine.deleteText")}
        onConfirm={() => toDelete && remove.mutate(toDelete.id)}
        onOpenChange={(open) => !open && setToDelete(null)}
        open={toDelete !== null}
        title={t("mine.deleteTitle")}
        variant="destructive"
      />
    </section>
  );
}
