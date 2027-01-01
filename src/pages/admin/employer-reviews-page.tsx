/** Reviews of employers are published only after somebody has read them. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { AdminPage, Choices, ListState } from "@/components/admin/admin-page";
import { czechDate } from "@/components/admin/admin-texts";
import { Field } from "@/components/admin/field";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  listForModeration,
  moderateReview,
  type OwnReview,
  type ReviewStatus,
} from "@/services/employers/employers-service";

const STATUSES: Record<ReviewStatus, string> = {
  pending: "Čekají",
  approved: "Schválené",
  rejected: "Zamítnuté",
};
const STATUS_ORDER = ["pending", "approved", "rejected"] as const;

function ReviewItem({ review }: { review: OwnReview }) {
  const queryClient = useQueryClient();
  const [reason, setReason] = useState(review.moderator_reason ?? "");
  const [reply, setReply] = useState(review.employer_reply ?? "");
  const [problem, setProblem] = useState("");
  const decide = useMutation({
    mutationFn: (status: "approved" | "rejected") =>
      moderateReview(review, status, reason, reply),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["employer-moderation"] });
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
    },
    onError: (error: { code?: string }) =>
      setProblem(
        error.code === "P0002"
          ? "Autor recenzi mezitím změnil nebo smazal. Přečtěte ji znovu."
          : "Uložení se nepovedlo."
      ),
  });
  const employer = review.employers;
  const scores = [
    `výplata ${review.rating_pay}`,
    `podmínky ${review.rating_conditions}`,
    `ubytování ${review.rating_accommodation ?? "-"}`,
    `vrátil(a) by se: ${review.would_return ? "ano" : "ne"}`,
  ].join(", ");

  return (
    <Card className="gap-3 p-4" data-testid="moderation-item">
      <h2 className="break-words font-semibold text-lg">
        {employer?.name}, {employer?.town} ({employer?.country_code},{" "}
        {employer?.kind})
      </h2>
      <p className="break-words text-muted-foreground text-sm">
        {review.role}, {review.worked_from.slice(0, 7)} až{" "}
        {review.worked_to.slice(0, 7)}. Odesláno {czechDate(review.updated_at)}.{" "}
        {review.show_name ? "Se jménem." : "Bez jména."}{" "}
        <Link
          className="underline"
          params={{ id: review.author_id }}
          to="/admin/members/$id"
        >
          Autor
        </Link>
      </p>
      <p className="text-sm">{scores}</p>
      <p className="whitespace-pre-line break-words">{review.text}</p>
      <Field
        help="Co firma k recenzi napsala. Uvidí to každý."
        label="Odpověď za firmu (zveřejní se s recenzí)"
      >
        {(id) => (
          <Textarea
            id={id}
            maxLength={1000}
            onChange={(e) => setReply(e.target.value)}
            value={reply}
          />
        )}
      </Field>
      <Field
        help="Napište, co má autor změnit."
        label="Důvod zamítnutí (autor ho uvidí)"
      >
        {(id) => (
          <Input
            id={id}
            maxLength={500}
            onChange={(e) => setReason(e.target.value)}
            value={reason}
          />
        )}
      </Field>
      {problem && (
        <p className="text-danger text-sm" role="alert">
          {problem}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          disabled={decide.isPending}
          onClick={() => decide.mutate("approved")}
          type="button"
        >
          {review.status === "approved" ? "Uložit odpověď" : "Schválit"}
        </Button>
        <Button
          disabled={decide.isPending || !reason.trim()}
          onClick={() => decide.mutate("rejected")}
          type="button"
          variant="destructive"
        >
          Zamítnout
        </Button>
      </div>
    </Card>
  );
}

const EmployerReviewsPage: React.FC = () => {
  const [status, setStatus] = useState<ReviewStatus>("pending");
  const query = useQuery({
    queryKey: ["employer-moderation", status],
    queryFn: () => listForModeration(status),
  });
  const { data } = query;
  return (
    <AdminPage
      filters={
        <Choices
          label="Stav recenze"
          names={STATUSES}
          onChange={setStatus}
          options={STATUS_ORDER}
          value={status}
        />
      }
      title="Recenze firem"
    >
      <ListState empty={data?.length === 0} query={query} />
      <div className="space-y-4">
        {data?.map((review) => (
          <ReviewItem
            key={`${review.id}-${review.updated_at}`}
            review={review}
          />
        ))}
      </div>
    </AdminPage>
  );
};

export default EmployerReviewsPage;
