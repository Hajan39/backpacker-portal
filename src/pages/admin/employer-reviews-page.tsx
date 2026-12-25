/**
 * Moderation of employer reviews. English only, like the rest of the admin.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { PageLayout } from "@/components/common/page-layout";
import { SEOHead } from "@/components/seo/seo-head";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  listForModeration,
  moderateReview,
  type OwnReview,
  type ReviewStatus,
} from "@/services/employers/employers-service";
import { formatDate } from "@/utils/format-date";

const inputClass =
  "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-base sm:text-sm";

function ReviewItem({ review }: { review: OwnReview }) {
  const queryClient = useQueryClient();
  const [reason, setReason] = useState(review.moderator_reason ?? "");
  const [reply, setReply] = useState(review.employer_reply ?? "");
  const [problem, setProblem] = useState("");
  const decide = useMutation({
    mutationFn: (status: "approved" | "rejected") =>
      moderateReview(review, status, reason, reply),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ["employer-moderation"] }),
    onError: (error: { code?: string }) =>
      setProblem(
        error.code === "P0002"
          ? "The author changed or deleted this review. Read it again."
          : "Saving failed."
      ),
  });
  const employer = review.employers;
  const scores = [
    `pay ${review.rating_pay}`,
    `conditions ${review.rating_conditions}`,
    `accommodation ${review.rating_accommodation ?? "-"}`,
    `would return ${review.would_return ? "yes" : "no"}`,
  ].join(", ");

  return (
    <Card className="gap-3 p-4" data-testid="moderation-item">
      <h2 className="break-words font-semibold text-lg">
        {employer?.name}, {employer?.town} ({employer?.country_code},{" "}
        {employer?.kind})
      </h2>
      <p className="break-words text-slate-600 text-sm">
        {review.role}, {review.worked_from.slice(0, 7)} to{" "}
        {review.worked_to.slice(0, 7)}. Sent {formatDate(review.updated_at)}.{" "}
        {review.show_name ? "Name shown." : "Anonymous."}{" "}
        <Link
          className="underline"
          params={{ uid: review.author_id }}
          to="/users/$uid"
        >
          Author profile
        </Link>
      </p>
      <p className="text-sm">{scores}</p>
      <p className="whitespace-pre-line break-words">{review.text}</p>
      <label className="block text-sm">
        <span className="font-medium">
          Reply on the employer's behalf (published with the review)
        </span>
        <textarea
          className={`${inputClass} mt-1 min-h-20`}
          maxLength={1000}
          onChange={(e) => setReply(e.target.value)}
          value={reply}
        />
      </label>
      <label className="block text-sm">
        <span className="font-medium">
          Reason for rejection (the author reads it)
        </span>
        <input
          className={`${inputClass} mt-1 h-11`}
          maxLength={500}
          onChange={(e) => setReason(e.target.value)}
          value={reason}
        />
      </label>
      {problem && (
        <p className="text-red-700 text-sm" role="alert">
          {problem}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          disabled={decide.isPending}
          onClick={() => decide.mutate("approved")}
          type="button"
          variant="success"
        >
          {review.status === "approved" ? "Save reply" : "Approve"}
        </Button>
        <Button
          disabled={decide.isPending || !reason.trim()}
          onClick={() => decide.mutate("rejected")}
          type="button"
          variant="destructive"
        >
          Reject
        </Button>
      </div>
    </Card>
  );
}

const EmployerReviewsPage: React.FC = () => {
  const [status, setStatus] = useState<ReviewStatus>("pending");
  const { data, isPending, isError } = useQuery({
    queryKey: ["employer-moderation", status],
    queryFn: () => listForModeration(status),
  });
  return (
    <PageLayout maxWidth="lg" title="Employer reviews">
      <SEOHead
        description="Moderation of employer reviews"
        noIndex
        title="Employer reviews"
      />
      <AdminNav />
      <div className="mb-4 flex flex-wrap gap-2">
        {(["pending", "approved", "rejected"] as const).map((value) => (
          <Button
            aria-pressed={status === value}
            key={value}
            onClick={() => setStatus(value)}
            type="button"
            variant={status === value ? "primary" : "outline"}
          >
            {value.charAt(0).toUpperCase() + value.slice(1)}
          </Button>
        ))}
      </div>
      {isPending && <p>Loading...</p>}
      {isError && (
        <p className="text-red-700" role="alert">
          The reviews could not be loaded.
        </p>
      )}
      {data?.length === 0 && <p>Nothing here.</p>}
      <div className="space-y-4">
        {data?.map((review) => (
          <ReviewItem
            key={`${review.id}-${review.updated_at}`}
            review={review}
          />
        ))}
      </div>
    </PageLayout>
  );
};

export default EmployerReviewsPage;
