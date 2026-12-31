import { useTranslation } from "react-i18next";
import { categoryLabel, perkLabel } from "@/components/jobs/labels";
import { formatPrice } from "@/utils/currency";
import { countryName } from "@/utils/job-format";
import { isJobPerk } from "@/utils/job-search";
import { getListingConditionLabel } from "@/utils/listing-labels";
import type { WatchCriteria } from "./watch-criteria";

const CATEGORY_KEYS: Record<string, string> = { camping_gear: "campingGear" };

/** The translation key of a category in the shared texts. */
export const categoryKey = (category: string) =>
  `translation:listings.categories.${CATEGORY_KEYS[category] ?? category}` as "translation:common.all";

/** One line saying what a saved search looks for. */
export function useDescribeWatch(): (watch: WatchCriteria) => string {
  const { t, i18n } = useTranslation(["watches", "stays", "translation"]);
  const { t: shared } = useTranslation();
  const locale = i18n.language;
  const day = (value: string) =>
    new Date(`${value}T12:00:00`).toLocaleDateString(locale);

  return (watch) => {
    const {
      search,
      category,
      condition,
      min_price,
      max_price,
      currency,
      place,
    } = watch;
    if (watch.kind === "ride") {
      const { date_from, date_to } = watch;
      return [
        `${place ?? "…"} → ${watch.to_place ?? "…"}`,
        (date_from || date_to) &&
          `${date_from ? day(date_from) : "…"} – ${date_to ? day(date_to) : "…"}`,
      ]
        .filter(Boolean)
        .join(" · ");
    }
    if (watch.kind === "stay") {
      return [
        t("watches:kinds.stay"),
        category &&
          t(category === "work" ? "stays:kinds.work" : "stays:kinds.free"),
        place && t("watches:summary.place", { place }),
        watch.country && countryName(watch.country, locale),
      ]
        .filter(Boolean)
        .join(" · ");
    }
    const isJob = watch.kind === "job";
    return [
      search && t("watches:summary.search", { search }),
      category &&
        (isJob ? categoryLabel(shared, category) : t(categoryKey(category))),
      condition && getListingConditionLabel(shared, condition),
      min_price !== null &&
        t("watches:summary.priceFrom", {
          price: formatPrice(min_price, currency, locale),
        }),
      max_price !== null &&
        t(
          watch.kind === "rental"
            ? "watches:summary.priceDay"
            : "watches:summary.price",
          { price: formatPrice(max_price, currency, locale) }
        ),
      place && t("watches:summary.place", { place }),
      watch.country && countryName(watch.country, locale),
      watch.duration &&
        shared(`jobs.durations.${watch.duration}`, watch.duration),
      ...watch.perks.filter(isJobPerk).map((perk) => perkLabel(shared, perk)),
    ]
      .filter(Boolean)
      .join(" · ");
  };
}
