import { useTranslation } from "react-i18next";
import { formatPrice } from "@/utils/currency";
import type { WatchCriteria } from "./watch-criteria";

const CATEGORY_KEYS: Record<string, string> = { camping_gear: "campingGear" };

/** The translation key of a category in the shared texts. */
export const categoryKey = (category: string) =>
  `translation:listings.categories.${CATEGORY_KEYS[category] ?? category}` as "translation:common.all";

/** One line saying what an alert looks for. */
export function useDescribeWatch(): (watch: WatchCriteria) => string {
  const { t, i18n } = useTranslation(["watches", "translation"]);
  return ({ search, category, max_price, currency, place }) =>
    [
      search && t("watches:summary.search", { search }),
      category && t(categoryKey(category)),
      max_price !== null &&
        t("watches:summary.price", {
          price: formatPrice(max_price, currency, i18n.language),
        }),
      place && t("watches:summary.place", { place }),
    ]
      .filter(Boolean)
      .join(" · ");
}
