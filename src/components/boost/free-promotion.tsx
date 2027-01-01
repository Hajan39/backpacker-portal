import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Notice } from "@/components/common/notice";
import { Button } from "@/components/ui/button";
import {
  daysText,
  type PromotionCredit,
  spendPromotionCredit,
} from "@/services/referrals/promotion-credits";

const REFUSALS = ["not_for_sale", "already_promoted", "payment_in_progress"];

/** Uses the days a member got for inviting friends. */
export function FreePromotion({
  credit,
  listing,
  onDone,
}: {
  credit: PromotionCredit;
  listing: string;
  onDone: () => void;
}) {
  const { t, i18n } = useTranslation(["invite", "boost"]);
  const queryClient = useQueryClient();
  const spend = useMutation({
    mutationFn: () => spendPromotionCredit(credit.id, listing),
    onSuccess: onDone,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ["promotion-credits"] }),
  });
  const refusal = REFUSALS.find((key) => spend.error?.message.includes(key));

  return (
    <Notice className="space-y-3">
      <p>{t("freeNote")}</p>
      {spend.isError && (
        <p className="text-danger" role="alert">
          {t(`boost:${(refusal ?? "error") as "error"}`)}
        </p>
      )}
      <Button
        className="h-auto min-h-11 whitespace-normal"
        disabled={spend.isSuccess}
        loading={spend.isPending}
        onClick={() => spend.mutate()}
      >
        {t("free", { days: daysText(credit.days, i18n.language) })}
      </Button>
    </Notice>
  );
}
