import { useTranslation } from "react-i18next";

export function formatRating(value: number, locale: string): string {
  return value.toLocaleString(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

/** "Feb 2026" in the reader's language, from "2026-02-01". */
export function formatMonth(date: string, locale: string): string {
  return new Date(`${date.slice(0, 7)}-15T12:00:00Z`).toLocaleDateString(
    locale,
    { month: "short", year: "numeric", timeZone: "UTC" }
  );
}

export function Stars({ rating }: { rating: number }) {
  const { t, i18n } = useTranslation("employers");
  const value = formatRating(rating, i18n.language);
  return (
    <span
      aria-label={t("rating", { rating: value })}
      className="whitespace-nowrap font-semibold text-foreground"
      role="img"
    >
      {value} <span aria-hidden>★</span>
    </span>
  );
}

type Scores = {
  rating_pay: number;
  rating_conditions: number;
  rating_accommodation: number | null;
};

export function ScoreList({ scores }: { scores: Scores }) {
  const { t } = useTranslation("employers");
  const rows = [
    ["ratings.pay", scores.rating_pay],
    ["ratings.conditions", scores.rating_conditions],
    ["ratings.accommodation", scores.rating_accommodation],
  ] as const;
  return (
    <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
      {rows.map(([key, value]) =>
        value === null ? null : (
          <div className="flex gap-2" key={key}>
            <dt className="text-muted-foreground">{t(key)}</dt>
            <dd>
              <Stars rating={value} />
            </dd>
          </div>
        )
      )}
    </dl>
  );
}
