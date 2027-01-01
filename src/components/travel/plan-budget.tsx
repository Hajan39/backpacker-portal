import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { LoadFailed } from "@/components/common/load-failed";
import { useAppForm } from "@/components/forms/form-context";
import { BudgetSummary } from "@/components/travel/budget-summary";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  amount,
  type BudgetForm,
  planBudget,
  SPLITS,
  type StoredBudget,
  savePlanBudget,
  toBudgetForm,
} from "@/services/travel/trip-budget";
import { tripProblem } from "@/services/travel/trip-service";
import { getAllCurrencies } from "@/utils/currency";

const MAX_TEXT = 1000;

function BudgetEditor({
  planId,
  budget,
  onDone,
}: {
  planId: string;
  budget: StoredBudget | null;
  onDone: () => void;
}) {
  const { t } = useTranslation(["trips", "translation"]);
  const queryClient = useQueryClient();
  // What the owner started from, also when a newer one arrives meanwhile.
  const [seen] = useState(budget);
  const save = useMutation({
    mutationFn: (value: BudgetForm) => savePlanBudget(planId, seen, value),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["trip", planId] });
      toast.success(t("saved"));
      onDone();
    },
  });
  const form = useAppForm({
    defaultValues: toBudgetForm(budget, "EUR"),
    onSubmit: ({ value }) => save.mutate(value),
  });
  const amounts = {
    onChange: ({ value }: { value: string }) =>
      amount.safeParse(value).success ? undefined : t("budget.badAmount"),
  };
  const problem = save.isError ? tripProblem(save.error) : null;

  return (
    <form
      className="space-y-4"
      data-testid="budget-form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <form.AppField name="total" validators={amounts}>
          {(field) => (
            <field.TextField
              autoComplete="off"
              help="trip.total"
              inputMode="decimal"
              label={t("budget.total")}
              name="total"
            />
          )}
        </form.AppField>
        <form.AppField name="per_person" validators={amounts}>
          {(field) => (
            <field.TextField
              autoComplete="off"
              help="trip.perPerson"
              inputMode="decimal"
              label={t("budget.perPerson")}
              name="per_person"
            />
          )}
        </form.AppField>
        <form.AppField name="currency">
          {(field) => (
            <field.Select
              help="common.currency"
              label={t("currency")}
              name="currency"
              options={getAllCurrencies().map(({ code }) => ({
                value: code,
                label: code,
              }))}
            />
          )}
        </form.AppField>
        <form.AppField name="split">
          {(field) => (
            <field.Choice
              help="trip.split"
              label={t("budget.split")}
              name="split"
              options={SPLITS.map((split) => ({
                value: split,
                label: t(`budget.${split}`),
              }))}
            />
          )}
        </form.AppField>
        <form.AppField name="deposit" validators={amounts}>
          {(field) => (
            <field.TextField
              autoComplete="off"
              help="trip.deposit"
              inputMode="decimal"
              label={t("budget.deposit")}
              name="deposit"
            />
          )}
        </form.AppField>
        <form.AppField name="deposit_due">
          {(field) => (
            <field.TextField
              help="trip.depositDue"
              label={t("budget.depositDue")}
              name="deposit_due"
              type="date"
            />
          )}
        </form.AppField>
      </div>
      <form.AppField name="shared_costs">
        {(field) => (
          <field.Textarea
            help="trip.sharedCosts"
            label={t("budget.sharedCosts")}
            maxLength={MAX_TEXT}
            name="shared_costs"
          />
        )}
      </form.AppField>
      <form.AppField name="own_costs">
        {(field) => (
          <field.Textarea
            help="trip.ownCosts"
            label={t("budget.ownCosts")}
            maxLength={MAX_TEXT}
            name="own_costs"
          />
        )}
      </form.AppField>
      <form.AppField name="settling">
        {(field) => (
          <field.Textarea
            help="trip.settling"
            label={t("budget.settling")}
            maxLength={MAX_TEXT}
            name="settling"
          />
        )}
      </form.AppField>
      <form.AppField name="note">
        {(field) => (
          <field.Textarea
            help="trip.budgetNote"
            label={t("budget.note")}
            maxLength={MAX_TEXT}
            name="note"
          />
        )}
      </form.AppField>
      <form.Field name="in_links">
        {(field) => (
          <div className="flex items-start gap-3">
            <Switch
              checked={field.state.value}
              id="budget-in-links"
              onCheckedChange={field.handleChange}
            />
            <div className="min-w-0 flex-1">
              <Label
                className="leading-6"
                help="trip.inLinks"
                htmlFor="budget-in-links"
              >
                {t("budget.inLinks")}
              </Label>
            </div>
          </div>
        )}
      </form.Field>
      {problem && (
        <p className="text-danger text-sm" role="alert">
          {t(problem === "conflict" ? "planChanged" : problem)}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button loading={save.isPending} type="submit">
          {t("translation:common.save")}
        </Button>
        <Button onClick={onDone} type="button" variant="outline">
          {t("translation:common.cancel")}
        </Button>
      </div>
    </form>
  );
}

/** What the trip costs, for the people on the plan. Only the owner changes it. */
export function PlanBudget({
  planId,
  canEdit,
}: {
  planId: string;
  canEdit: boolean;
}) {
  const { t } = useTranslation(["trips", "translation"]);
  const [editing, setEditing] = useState(false);
  const {
    data: budget,
    isPending,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["trip", planId, "budget"],
    queryFn: () => planBudget(planId),
  });

  if (isPending) {
    return (
      <p className="text-muted-foreground">{t("translation:common.loading")}</p>
    );
  }
  if (isError) {
    return <LoadFailed onRetry={() => void refetch()} />;
  }
  if (editing) {
    return (
      <BudgetEditor
        budget={budget}
        onDone={() => setEditing(false)}
        planId={planId}
      />
    );
  }
  return (
    <div className="space-y-4">
      {budget ? (
        <BudgetSummary budget={budget} />
      ) : (
        <p className="text-muted-foreground">
          {t(canEdit ? "budget.hint" : "budget.none")}
        </p>
      )}
      {canEdit && (
        <Button
          aria-label={
            budget
              ? `${t("translation:common.edit")}: ${t("budget.title")}`
              : undefined
          }
          onClick={() => setEditing(true)}
          variant="outline"
        >
          {budget ? t("translation:common.edit") : t("budget.add")}
        </Button>
      )}
    </div>
  );
}
