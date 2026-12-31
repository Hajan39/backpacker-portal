import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ReportButton } from "@/components/trust/report-button";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { MemberAvatar } from "@/components/user/member-avatar";
import { useAuth } from "@/contexts/auth/auth-context";
import {
  deleteSpot,
  getSpotAuthor,
  type Spot,
} from "@/services/outdoors/spots-service";

function OwnerButtons({ spot }: { spot: Spot }) {
  const navigate = useNavigate();
  const { t } = useTranslation("stays");
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const remove = useMutation({
    mutationFn: () => deleteSpot(spot.id),
    onSuccess: async () => {
      await navigate({ to: "/stays/outdoors" });
      await queryClient.invalidateQueries({ queryKey: ["spots"] });
    },
    onError: () => toast.error(t("errors.generic")),
  });
  return (
    <div className="flex flex-wrap gap-2">
      <Button asChild variant="outline">
        <Link search={{ spot: spot.id }} to="/stays/spot">
          {t("outdoors:spot.edit")}
        </Link>
      </Button>
      <Button
        loading={remove.isPending}
        onClick={() => setConfirming(true)}
        type="button"
        variant="destructive"
      >
        {t("delete")}
      </Button>
      <ConfirmDialog
        cancelLabel={t("translation:common.back")}
        confirmLabel={t("delete")}
        description={t("deleteConfirm.text")}
        onConfirm={() => remove.mutate()}
        onOpenChange={setConfirming}
        open={confirming}
        title={t("outdoors:spot.deleteTitle")}
        variant="destructive"
      />
    </div>
  );
}

/** What a member wrote, who it was, and what can be done about it. */
export function SpotDetails({ spot }: { spot: Spot }) {
  const { t } = useTranslation("outdoors");
  const { currentUser } = useAuth();
  const userId = currentUser?.id;
  const { data: author } = useQuery({
    queryKey: ["spots", "author", spot.id, userId],
    queryFn: () => getSpotAuthor(spot.id),
    enabled: Boolean(userId),
  });
  return (
    <>
      <p className="wrap-anywhere whitespace-pre-line text-foreground">
        {spot.note}
      </p>
      <p className="font-medium text-foreground text-sm">
        {t(`spot.accessNote.${spot.access}`)}
      </p>
      <div className="flex flex-wrap items-center gap-x-3 text-sm">
        <span className="text-muted-foreground">{t("spot.by")}</span>
        {author && (
          <Link
            className="wrap-anywhere inline-flex min-h-11 min-w-0 items-center gap-2 font-medium text-primary underline underline-offset-2"
            params={{ uid: author.member_id }}
            to="/users/$uid"
          >
            <MemberAvatar name={author.name} photo={author.picture} />
            {author.name}
          </Link>
        )}
        {author?.member_id !== userId && (
          <ReportButton id={spot.id} type="spot" />
        )}
      </div>
      {author && author.member_id === userId && <OwnerButtons spot={spot} />}
    </>
  );
}
