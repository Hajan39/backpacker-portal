import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Field, fieldClass } from "@/components/meet/meet-ui";
import { Button } from "@/components/ui/button";
import {
  planFinances,
  saveTripFinances,
  type TripFinances,
  tripProblem,
} from "@/services/travel/trip-service";
import { getAllCurrencies } from "@/utils/currency";

const optionalAmount = (value: FormDataEntryValue | null): number | null => {
  const text = String(value ?? "").trim();
  if (!text) {
    return null;
  }
  const amount = Number(text);
  return Number.isFinite(amount) && amount >= 0 ? amount : null;
};

function FinanceEditor({
  planId,
  initial,
  canEdit,
}: {
  planId: string;
  initial: TripFinances | null;
  canEdit: boolean;
}) {
  const { t } = useTranslation("trips");
  const { t: tr } = useTranslation();
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: async (form: FormData) =>
      saveTripFinances(planId, {
        currency: String(form.get("currency") || "EUR"),
        estimated_total: optionalAmount(form.get("estimated_total")),
        estimated_per_person: optionalAmount(form.get("estimated_per_person")),
        split_method: String(form.get("split_method") || "equal"),
        shared_costs: String(form.get("shared_costs") || ""),
        individual_costs: String(form.get("individual_costs") || ""),
        deposit_amount: optionalAmount(form.get("deposit_amount")),
        deposit_due: String(form.get("deposit_due") || "") || null,
        settlement_note: String(form.get("settlement_note") || ""),
        public_note: String(form.get("public_note") || ""),
        share_budget: form.get("share_budget") === "on",
      }),
    onSuccess: async () => {
      toast.success(t("saved"));
      await queryClient.invalidateQueries({
        queryKey: ["trip", planId, "finances"],
      });
    },
    onError: (error) => toast.error(t(tripProblem(error))),
  });

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    save.mutate(new FormData(event.currentTarget));
  };

  return (
    <form
      className="space-y-4"
      data-testid="trip-finances-form"
      key={initial?.updated_at ?? "new"}
      onSubmit={submit}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t("finance.currency")}>
          <select
            className={fieldClass}
            defaultValue={initial?.currency ?? "EUR"}
            disabled={!canEdit}
            name="currency"
          >
            {getAllCurrencies().map(({ code }) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t("finance.estimatedTotal")}>
          <input
            className={fieldClass}
            defaultValue={initial?.estimated_total ?? ""}
            disabled={!canEdit}
            min={0}
            name="estimated_total"
            step="0.01"
            type="number"
          />
        </Field>
        <Field label={t("finance.perPerson")}>
          <input
            className={fieldClass}
            defaultValue={initial?.estimated_per_person ?? ""}
            disabled={!canEdit}
            min={0}
            name="estimated_per_person"
            step="0.01"
            type="number"
          />
        </Field>
        <Field label={t("finance.splitMethod")}>
          <select
            className={fieldClass}
            defaultValue={initial?.split_method ?? "equal"}
            disabled={!canEdit}
            name="split_method"
          >
            <option value="equal">{t("finance.split.equal")}</option>
            <option value="individual">{t("finance.split.individual")}</option>
            <option value="agreed">{t("finance.split.agreed")}</option>
          </select>
        </Field>
      </div>
      <Field label={t("finance.sharedCosts")}>
        <textarea
          className={fieldClass}
          defaultValue={initial?.shared_costs ?? ""}
          disabled={!canEdit}
          maxLength={1000}
          name="shared_costs"
          rows={2}
        />
      </Field>
      <Field label={t("finance.individualCosts")}>
        <textarea
          className={fieldClass}
          defaultValue={initial?.individual_costs ?? ""}
          disabled={!canEdit}
          maxLength={1000}
          name="individual_costs"
          rows={2}
        />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t("finance.depositAmount")}>
          <input
            className={fieldClass}
            defaultValue={initial?.deposit_amount ?? ""}
            disabled={!canEdit}
            min={0}
            name="deposit_amount"
            step="0.01"
            type="number"
          />
        </Field>
        <Field label={t("finance.depositDue")}>
          <input
            className={fieldClass}
            defaultValue={initial?.deposit_due ?? ""}
            disabled={!canEdit}
            name="deposit_due"
            type="date"
          />
        </Field>
      </div>
      <Field label={t("finance.settlement")}>
        <textarea
          className={fieldClass}
          defaultValue={initial?.settlement_note ?? ""}
          disabled={!canEdit}
          maxLength={1000}
          name="settlement_note"
          rows={2}
        />
      </Field>
      <Field label={t("finance.publicNote")}>
        <textarea
          className={fieldClass}
          defaultValue={initial?.public_note ?? ""}
          disabled={!canEdit}
          maxLength={1000}
          name="public_note"
          rows={2}
        />
      </Field>
      <label className="flex items-start gap-2 text-foreground text-sm">
        <input
          className="mt-1 size-4"
          defaultChecked={initial?.share_budget ?? false}
          disabled={!canEdit}
          name="share_budget"
          type="checkbox"
        />
        <span>
          {t("finance.shareBudget")}
          <span className="mt-1 block text-muted-foreground">
            {t("finance.shareHint")}
          </span>
        </span>
      </label>
      {canEdit && (
        <Button
          disabled={save.isPending}
          loading={save.isPending}
          type="submit"
        >
          {tr("common.save")}
        </Button>
      )}
    </form>
  );
}

export function TripFinancesSection({
  planId,
  canEdit,
}: {
  planId: string;
  canEdit: boolean;
}) {
  const { t } = useTranslation("trips");
  const { t: tr } = useTranslation();
  const { data, isPending, isError } = useQuery({
    queryKey: ["trip", planId, "finances"],
    queryFn: () => planFinances(planId),
  });

  if (isPending) {
    return <p className="text-muted-foreground">{tr("common.loading")}</p>;
  }
  if (isError) {
    return (
      <p className="text-danger" role="alert">
        {t("failed")}
      </p>
    );
  }
  return <FinanceEditor canEdit={canEdit} initial={data} planId={planId} />;
}
