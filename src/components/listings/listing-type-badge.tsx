import { useTranslation } from "react-i18next";
import { LISTING_CATEGORIES, type ListingCategory } from "@/types/listings";
import { Badge } from "../ui/badge";

type ListingTypeBadgeProps = {
  type: ListingCategory;
};

export function ListingTypeBadge({ type }: ListingTypeBadgeProps) {
  const { t } = useTranslation();
  const typeConfig = {
    [LISTING_CATEGORIES.VEHICLE]: {
      label: t("listings.categories.vehicle", "Vehicle"),
      className: "bg-purple-100 text-purple-800",
      icon: "🚐",
    },
    [LISTING_CATEGORIES.CAMPING_GEAR]: {
      label: t("listings.categories.campingGear", "Camping Gear"),
      className: "bg-emerald-100 text-emerald-800",
      icon: "🎒",
    },
    [LISTING_CATEGORIES.ELECTRONICS]: {
      label: t("listings.categories.electronics", "Electronics"),
      className: "bg-yellow-100 text-yellow-800",
      icon: "📱",
    },
    [LISTING_CATEGORIES.TOOLS]: {
      label: t("listings.categories.tools", "Tools"),
      className: "bg-green-100 text-green-800",
      icon: "🛠",
    },
    [LISTING_CATEGORIES.CLOTHING]: {
      label: t("listings.categories.clothing", "Clothing"),
      className: "bg-pink-100 text-pink-800",
      icon: "👕",
    },
    [LISTING_CATEGORIES.OTHER]: {
      label: t("listings.categories.other", "Other"),
      className: "bg-gray-100 text-gray-800",
      icon: "📦",
    },
  };
  const config =
    typeConfig[type as keyof typeof typeConfig] ||
    typeConfig[LISTING_CATEGORIES.OTHER];

  return (
    <Badge className={config.className}>
      {config.icon} {config.label}
    </Badge>
  );
}
