import { useTranslation } from "react-i18next";
import { formatDay, formatMoney } from "@/pages/tools/format";
import type { TripBudget } from "@/services/travel/trip-budget";

/** The budget to read: for people on the plan, and without `settling` in links. */
export function BudgetSummary({
  budget,
}: {
  budget: Omit<TripBudget, "settling"> & Partial<Pick<TripBudget, "settling">>;
}) {
  const { t, i18n } = useTranslation("trips");
  const locale = i18n.resolvedLanguage;
  const money = (value: number | null) =>
    value === null ? null : formatMoney(Number(value), budget.currency, locale);
  const rows = [
    ["total", money(budget.total)],
    ["perPerson", money(budget.per_person)],
    ["split", t(`budget.${budget.split}`)],
    ["deposit", money(budget.deposit)],
    ["depositDue", budget.deposit_due && formatDay(budget.deposit_due, locale)],
    ["sharedCosts", budget.shared_costs],
    ["ownCosts", budget.own_costs],
    ["settling", budget.settling],
    ["note", budget.note],
  ].filter(([, value]) => value);
  return (
    <div className="space-y-3" data-testid="trip-budget">
      <dl className="space-y-2 text-sm">
        {rows.map(([key, value]) => (
          <div className="grid gap-x-4 sm:grid-cols-[2fr_3fr]" key={key}>
            <dt className="text-muted-foreground">{t(`budget.${key}`)}</dt>
            <dd className="wrap-anywhere whitespace-pre-line text-foreground">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <p className="text-muted-foreground text-sm">{t("budget.estimate")}</p>
    </div>
  );
}
