import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Field, fieldClass } from "@/components/meet/meet-ui";
import {
  countDays,
  localToday,
  type Period,
  rentalProblem,
  rentalTotal,
} from "@/services/rentals/rental-days";
import {
  RENTAL_ERRORS,
  type Rental,
  type RentalOffer,
  type RentalTerms,
} from "@/services/rentals/rentals-service";
import { UserService } from "@/services/user/user-service";
import { formatPrice } from "@/utils/currency";
import { dbErrorKey } from "@/utils/db-error";
import { formatDay } from "@/utils/local-date";
import {
  AvailabilityCalendar,
  type MarkedPeriod,
} from "./availability-calendar";

export const cardClass =
  "space-y-4 rounded-2xl border border-border bg-card p-4 sm:p-6";

/** Runs one change, says what went wrong and reloads either way. */
export function useRentalChange() {
  const { t } = useTranslation("rentals");
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const run = async (change: () => Promise<unknown>): Promise<boolean> => {
    setBusy(true);
    setError(undefined);
    let done = true;
    try {
      await change();
    } catch (e) {
      done = false;
      setError(t(`errors.${dbErrorKey(e, RENTAL_ERRORS)}`));
    }
    await queryClient.invalidateQueries({ queryKey: ["rentals"] });
    setBusy(false);
    return done;
  };
  return { busy, error, setError, run };
}

export function ErrorText({ children }: { children?: string }) {
  return children ? (
    <p className="text-danger text-sm" role="alert">
      {children}
    </p>
  ) : null;
}

export function usePerson(id: string | null) {
  return useQuery({
    queryKey: ["participant", id],
    queryFn: () => UserService.getProfile(id as string),
    enabled: id !== null,
  }).data;
}

export const isOverdue = (
  rental: Pick<Rental, "status" | "last_day">
): boolean => rental.status === "active" && rental.last_day < localToday();

export function StatusText({
  rental,
}: {
  rental: Pick<Rental, "status" | "last_day">;
}) {
  const { t } = useTranslation("rentals");
  const overdue = isOverdue(rental);
  return (
    <span
      className={`font-semibold ${overdue ? "text-danger" : "text-foreground"}`}
      data-testid="rental-status"
    >
      {t(`status.${overdue ? "overdue" : rental.status}`)}
    </span>
  );
}

export function useRentalTexts() {
  const { t, i18n } = useTranslation("rentals");
  const language = i18n.resolvedLanguage;
  const money = (amount: number, currency: string) =>
    formatPrice(amount, currency, language);
  return {
    money,
    days: ({ first_day, last_day }: Period) =>
      `${formatDay(first_day, language)}${
        first_day === last_day ? "" : ` – ${formatDay(last_day, language)}`
      } (${t("days", { count: countDays(first_day, last_day) })})`,
    perDay: ({ price_per_day, currency }: RentalTerms) =>
      price_per_day > 0
        ? t("perDay", { price: money(price_per_day, currency) })
        : t("free"),
    deposit: ({ deposit, currency }: RentalTerms) =>
      deposit > 0
        ? t("depositValue", { amount: money(deposit, currency) })
        : t("noDeposit"),
  };
}

type DaysProps = {
  first: string;
  last: string;
  onChange: (first: string, last: string) => void;
  marked: MarkedPeriod[];
  max?: string | null;
  min?: string;
};

/** The same two days as fields and as a calendar. */
export function DaysPicker({
  first,
  last,
  onChange,
  marked,
  min = localToday(),
  max = null,
}: DaysProps) {
  const { t } = useTranslation("rentals");
  const choose = (day: string) =>
    first && !last && day >= first ? onChange(first, day) : onChange(day, "");
  return (
    <div className="space-y-4">
      <p className="text-muted-foreground text-sm">{t("calendar.hint")}</p>
      <AvailabilityCalendar
        chosen={{ first, last }}
        marked={marked}
        max={max}
        min={min}
        onChoose={choose}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field help="rental.first" label={t("from")}>
          <input
            className={fieldClass}
            max={max ?? undefined}
            min={min}
            name="first"
            onChange={(event) => onChange(event.target.value, last)}
            required
            type="date"
            value={first}
          />
        </Field>
        <Field help="rental.last" label={t("to")}>
          <input
            className={fieldClass}
            max={max ?? undefined}
            min={first || min}
            name="last"
            onChange={(event) => onChange(first, event.target.value)}
            required
            type="date"
            value={last}
          />
        </Field>
      </div>
      <p className="text-muted-foreground text-sm">{t("bothDays")}</p>
    </div>
  );
}

const later = (a: string, b: string | null) => (b !== null && b > a ? b : a);

/** Days for one offer, with the price they come to. */
export function RentalDays({
  offer,
  taken,
  first,
  last,
  onChange,
}: {
  offer: RentalOffer;
  taken: Period[];
  first: string;
  last: string;
  onChange: (first: string, last: string) => void;
}) {
  const { t } = useTranslation("rentals");
  const { money } = useRentalTexts();
  const problem =
    first && last ? rentalProblem(first, last, offer, taken) : null;
  const days = first && last && last >= first ? countDays(first, last) : 0;
  return (
    <>
      <DaysPicker
        first={first}
        last={last}
        marked={taken.map((period) => ({ ...period, state: "taken" }))}
        max={offer.available_to}
        min={later(localToday(), offer.available_from)}
        onChange={onChange}
      />
      <ErrorText>{problem ? t(`errors.${problem}`) : undefined}</ErrorText>
      {days > 0 && !problem && (
        <p className="text-foreground" data-testid="rental-total">
          {t("total", { days: t("days", { count: days }) })}:{" "}
          <strong>
            {offer.price_per_day > 0
              ? money(rentalTotal(offer.price_per_day, days), offer.currency)
              : t("free")}
          </strong>
        </p>
      )}
    </>
  );
}
